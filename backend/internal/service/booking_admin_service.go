package service

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"
	"time"
	"unicode/utf8"

	"happy-home/backend/internal/models"
)

// adminPageSize là số đơn mỗi trang trong danh sách của admin, khớp với hợp đồng.
const adminPageSize = 20

// maxReasonLen là số ký tự tối đa của lý do từ chối hoặc hủy, khớp với hợp đồng.
const maxReasonLen = 500

// canChangeStatus cho biết admin có được đổi đơn từ from sang to không.
// Đơn đã hoàn thành, đã hủy, đã từ chối hoặc đã hết hạn không đổi nữa.
func canChangeStatus(from, to string) bool {
	switch to {
	case models.BookingConfirmed, models.BookingRejected:
		return from == models.BookingPending
	case models.BookingCancelled:
		return from == models.BookingPending || from == models.BookingConfirmed
	case models.BookingCompleted:
		return from == models.BookingConfirmed
	default:
		return false
	}
}

// needsReason cho biết trạng thái đích có bắt buộc lý do không.
func needsReason(to string) bool {
	return to == models.BookingRejected || to == models.BookingCancelled
}

func (s *bookingService) ListAdminBookings(
	ctx context.Context, branch, status string, page int,
) (models.AdminBookingPage, error) {
	if status != "" && !isBookingStatus(status) {
		return models.AdminBookingPage{}, fmt.Errorf("trạng thái %q: %w", status, models.ErrInvalidInput)
	}

	if page < 1 {
		return models.AdminBookingPage{}, fmt.Errorf("trang %d: %w", page, models.ErrInvalidInput)
	}

	if err := s.expireOverdueHolds(ctx, s.clock.Now()); err != nil {
		return models.AdminBookingPage{}, err
	}

	items, total, err := s.bookings.ListAdminBookings(ctx, branch, status, adminPageSize, (page-1)*adminPageSize)
	if err != nil {
		return models.AdminBookingPage{}, err
	}

	lastPage := max(1, int(math.Ceil(float64(total)/adminPageSize)))
	if page > lastPage {
		page = lastPage
		items, _, err = s.bookings.ListAdminBookings(ctx, branch, status, adminPageSize, (page-1)*adminPageSize)
		if err != nil {
			return models.AdminBookingPage{}, err
		}
	}

	return models.AdminBookingPage{Items: items, Page: page, PageSize: adminPageSize, Total: total}, nil
}

func (s *bookingService) GetAdminBooking(ctx context.Context, code string) (models.AdminBooking, error) {
	if err := s.expireOverdueHolds(ctx, s.clock.Now()); err != nil {
		return models.AdminBooking{}, err
	}

	return s.bookings.FindAdminBookingByCode(ctx, code)
}

func (s *bookingService) ConfirmBooking(ctx context.Context, actor models.Admin, code string) (models.AdminBooking, error) {
	return s.changeAdminStatus(ctx, actor, code, models.BookingConfirmed, "")
}

func (s *bookingService) RejectBooking(
	ctx context.Context, actor models.Admin, code, reason string,
) (models.AdminBooking, error) {
	return s.changeAdminStatus(ctx, actor, code, models.BookingRejected, reason)
}

func (s *bookingService) CancelBooking(
	ctx context.Context, actor models.Admin, code, reason string,
) (models.AdminBooking, error) {
	return s.changeAdminStatus(ctx, actor, code, models.BookingCancelled, reason)
}

func (s *bookingService) CompleteBooking(ctx context.Context, actor models.Admin, code string) (models.AdminBooking, error) {
	return s.changeAdminStatus(ctx, actor, code, models.BookingCompleted, "")
}

func (s *bookingService) ListBookingHistory(ctx context.Context, code string) ([]models.BookingHistoryEntry, error) {
	if err := s.expireOverdueHolds(ctx, s.clock.Now()); err != nil {
		return nil, err
	}

	booking, err := s.bookings.FindAdminBookingByCode(ctx, code)
	if err != nil {
		return nil, err
	}

	return s.bookings.ListBookingStatusHistory(ctx, booking.ID)
}

// changeAdminStatus đổi trạng thái đơn, nhả lịch khi cần, và ghi lịch sử cùng nhật ký trong một giao dịch.
// Đơn quá hạn giữ chỗ được chuyển sang hết hạn trước, nên xác nhận đơn đó sẽ trả models.ErrInvalidTransition.
func (s *bookingService) changeAdminStatus(
	ctx context.Context, actor models.Admin, code, to, reason string,
) (models.AdminBooking, error) {
	reason = strings.TrimSpace(reason)
	if needsReason(to) && reason == "" {
		return models.AdminBooking{}, fmt.Errorf("thiếu lý do: %w", models.ErrInvalidInput)
	}

	if utf8.RuneCountInString(reason) > maxReasonLen {
		return models.AdminBooking{}, fmt.Errorf("lý do quá dài: %w", models.ErrInvalidInput)
	}

	now := s.clock.Now()
	if err := s.expireOverdueHolds(ctx, now); err != nil {
		return models.AdminBooking{}, err
	}

	var result models.AdminBooking

	err := s.bookings.Transact(ctx, func(txCtx context.Context) error {
		booking, err := s.bookings.FindAdminBookingByCode(txCtx, code)
		if err != nil {
			return err
		}

		if !canChangeStatus(booking.Status, to) {
			return fmt.Errorf("đơn %s đang %s, không đổi sang %s: %w", code, booking.Status, to, models.ErrInvalidTransition)
		}

		changed, err := s.bookings.UpdateBookingStatus(txCtx, booking.ID, booking.Status, to, now)
		if err != nil {
			return err
		}

		if !changed {
			return fmt.Errorf("đơn %s vừa đổi trạng thái: %w", code, models.ErrConflict)
		}

		// Từ chối, hủy và hoàn thành đều không còn giữ lịch; chỉ đơn đã xác nhận mới giữ.
		if to != models.BookingConfirmed {
			if err := s.bookings.ReleaseBookingOccupancy(txCtx, booking.ID); err != nil {
				return err
			}
		}

		change := models.StatusChange{
			BookingID: booking.ID,
			Code:      code,
			Actor:     actor,
			From:      booking.Status,
			To:        to,
			Reason:    reason,
			At:        now,
		}

		if err := s.bookings.InsertStatusHistory(txCtx, change); err != nil {
			return err
		}

		if err := s.recordAudit(txCtx, change); err != nil {
			return err
		}

		if err := s.enqueueStatusChanged(txCtx, booking.Booking, to, reason); err != nil {
			return err
		}

		result, err = s.bookings.FindAdminBookingByCode(txCtx, code)

		return err
	})

	return result, err
}

// expireOverdueHolds chuyển đơn quá hạn giữ chỗ sang hết hạn, nhả lịch và xếp email cho khách trong một giao dịch.
// Khóa dòng khi đọc nên việc xác nhận của admin không chen vào giữa.
func (s *bookingService) expireOverdueHolds(ctx context.Context, now time.Time) error {
	return s.bookings.Transact(ctx, func(txCtx context.Context) error {
		overdue, err := s.bookings.ListOverdueHolds(txCtx, now)
		if err != nil {
			return err
		}

		if len(overdue) == 0 {
			return nil
		}

		if err := s.bookings.ExpireOverdueHolds(txCtx, now); err != nil {
			return err
		}

		for _, booking := range overdue {
			if err := s.enqueueStatusChanged(txCtx, booking, models.BookingExpired, ""); err != nil {
				return err
			}
		}

		return nil
	})
}

// enqueueStatusChanged xếp email cho khách khi đơn được xác nhận, từ chối, hủy, hoàn thành hoặc hết hạn.
func (s *bookingService) enqueueStatusChanged(ctx context.Context, booking models.Booking, to, reason string) error {
	kind, ok := statusNotificationKind(to)
	if !ok {
		return nil
	}

	booking.Status = to
	notification, ok := customerBookingNotification(booking, kind, reason)
	if !ok {
		return nil
	}

	return s.bookings.EnqueueNotification(ctx, notification)
}

// recordAudit ghi nhật ký thao tác với trạng thái trước và sau. Lý do chỉ có khi đơn bị từ chối hoặc hủy.
func (s *bookingService) recordAudit(ctx context.Context, change models.StatusChange) error {
	before, err := json.Marshal(map[string]string{"status": change.From})
	if err != nil {
		return fmt.Errorf("marshal before: %w", err)
	}

	after := map[string]string{"status": change.To}
	if change.Reason != "" {
		after["reason"] = change.Reason
	}

	afterJSON, err := json.Marshal(after)
	if err != nil {
		return fmt.Errorf("marshal after: %w", err)
	}

	return s.bookings.InsertAuditEvent(ctx, models.AuditEvent{
		AdminID:  change.Actor.ID,
		Entity:   "booking",
		EntityID: change.Code,
		Action:   "status." + change.To,
		Before:   before,
		After:    afterJSON,
		At:       change.At,
	})
}

func isBookingStatus(status string) bool {
	switch status {
	case models.BookingPending, models.BookingConfirmed, models.BookingRejected,
		models.BookingCancelled, models.BookingExpired, models.BookingCompleted:
		return true
	default:
		return false
	}
}
