package service

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"

	"happy-home/backend/internal/clientip"
	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// Giới hạn gửi đơn để chống spam, theo hợp đồng đã chốt ở docs/design.md mục 12.
const (
	maxSubmissionsPerIPPerHour   = 10
	maxSubmissionsPerPhonePerDay = 5
	maxPendingPerPhone           = 3
)

// codeAlphabet bỏ các ký tự dễ nhầm; 32 ký tự chia hết 256 nên mỗi byte ngẫu nhiên đều được dùng công bằng.
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

// BookingService nghiệp vụ đặt phòng: gửi yêu cầu, chống trùng và spam, và tra cứu đơn.
type BookingService interface {
	// CreateBooking ghi đơn chờ duyệt. Gửi lại cùng khóa với nội dung giống sẽ trả đơn cũ.
	CreateBooking(ctx context.Context, req models.BookingRequest) (models.Booking, error)
	// LookupBooking trả đơn khi mã và số điện thoại khớp; không khớp trả models.ErrNotFound.
	LookupBooking(ctx context.Context, code, phone string) (models.Booking, error)
	// CreateAdminBooking admin tạo đơn cho khách gọi điện: không tính giới hạn gửi đơn, ghi nhật ký.
	CreateAdminBooking(ctx context.Context, actor models.Admin, req models.BookingRequest) (models.Booking, error)
	// ListSettings trả toàn bộ cấu hình; UpdateSetting đổi một cấu hình và trả các đơn đang giữ lịch nằm ngoài cấu hình mới.
	ListSettings(ctx context.Context) ([]models.Setting, error)
	UpdateSetting(ctx context.Context, actor models.Admin, key, value string) (models.Setting, []models.AffectedBooking, error)
	// ListRoomBlocks, CreateRoomBlock, DeleteRoomBlock quản lý khóa lịch của admin.
	ListRoomBlocks(ctx context.Context, slug string, from, to time.Time) ([]models.RoomBlock, error)
	// AdminCalendar trả lịch của cơ sở trong khoảng ngày; cơ sở không có trả models.ErrNotFound.
	AdminCalendar(ctx context.Context, branchSlug string, from, to time.Time) (models.AdminCalendar, error)
	CreateRoomBlock(ctx context.Context, actor models.Admin, slug string, stay models.QuoteRequest, reason string) (models.RoomBlock, error)
	DeleteRoomBlock(ctx context.Context, actor models.Admin, id int64) error
	// ListAdminBookings trả một trang đơn cho admin, lọc theo cơ sở và trạng thái nếu khác rỗng. Trang vượt quá số trang thật thì trả trang cuối.
	ListAdminBookings(ctx context.Context, branch, status string, page int) (models.AdminBookingPage, error)
	// GetAdminBooking trả đơn đầy đủ cho admin; không có đơn trả models.ErrNotFound.
	GetAdminBooking(ctx context.Context, code string) (models.AdminBooking, error)
	// ConfirmBooking, RejectBooking, CancelBooking, CompleteBooking đổi trạng thái do admin thực hiện.
	// Đơn không ở trạng thái cho phép trả models.ErrInvalidTransition.
	ConfirmBooking(ctx context.Context, actor models.Admin, code string) (models.AdminBooking, error)
	RejectBooking(ctx context.Context, actor models.Admin, code, reason string) (models.AdminBooking, error)
	CancelBooking(ctx context.Context, actor models.Admin, code, reason string) (models.AdminBooking, error)
	CompleteBooking(ctx context.Context, actor models.Admin, code string) (models.AdminBooking, error)
	// ListBookingHistory trả lịch sử đổi trạng thái của đơn, cũ trước mới sau.
	ListBookingHistory(ctx context.Context, code string) ([]models.BookingHistoryEntry, error)
}

type bookingService struct {
	bookings repository.BookingRepository
	rooms    repository.RoomRepository
	clock    clock.Clock
	ipSecret []byte
}

// NewBookingService tạo BookingService. ipSecret là khóa băm IP; không được ghi vào log.
func NewBookingService(
	bookings repository.BookingRepository, rooms repository.RoomRepository, appClock clock.Clock, ipSecret string,
) BookingService {
	return &bookingService{bookings: bookings, rooms: rooms, clock: appClock, ipSecret: []byte(ipSecret)}
}

func (s *bookingService) CreateBooking(ctx context.Context, req models.BookingRequest) (models.Booking, error) {
	return s.createBooking(ctx, req, nil)
}

// CreateAdminBooking dùng chung luật giữ lịch và giá với đơn trên web, chỉ bỏ giới hạn gửi đơn của khách.
func (s *bookingService) CreateAdminBooking(
	ctx context.Context, actor models.Admin, req models.BookingRequest,
) (models.Booking, error) {
	return s.createBooking(ctx, req, &actor)
}

func (s *bookingService) createBooking(ctx context.Context, req models.BookingRequest, actor *models.Admin) (models.Booking, error) {
	req.CustomerPhone = strings.TrimSpace(req.CustomerPhone)

	detail, err := s.rooms.GetRoom(ctx, req.RoomSlug)
	if err != nil {
		return models.Booking{}, fmt.Errorf("find room: %w", err)
	}

	if req.Guests > detail.MaxGuests {
		return models.Booking{}, fmt.Errorf("số khách %d vượt sức chứa %d: %w", req.Guests, detail.MaxGuests, models.ErrInvalidInput)
	}

	ipHash := s.hashIP(clientip.FromContext(ctx))

	// Nhả chỗ của đơn quá hạn trước, trong lệnh riêng đã commit. Kiểm tra lịch đọc qua pool, nên nếu việc này
	// nằm trong cùng giao dịch thì kiểm tra lịch sẽ không thấy chỗ đã nhả.
	now := s.clock.Now()
	if err := s.expireOverdueHolds(ctx, now); err != nil {
		return models.Booking{}, fmt.Errorf("expire holds: %w", err)
	}

	var booking models.Booking

	err = s.bookings.Transact(ctx, func(ctx context.Context) error {
		// Khóa theo IP rồi theo số điện thoại, luôn cùng thứ tự để không bị khóa chéo.
		if err := s.bookings.LockKeys(ctx, "ip:"+ipHash, "phone:"+req.CustomerPhone); err != nil {
			return err
		}

		existing, err := s.bookings.FindBookingByIdempotencyKey(ctx, req.IdempotencyKey)
		if err == nil {
			if !sameRequest(existing, detail.ID, req) {
				return fmt.Errorf("khóa gửi đơn đã dùng cho yêu cầu khác: %w", models.ErrConflict)
			}

			booking = existing

			return nil
		}

		if !errors.Is(err, models.ErrNotFound) {
			return fmt.Errorf("find by key: %w", err)
		}

		if actor == nil {
			// Kiểm sau phần gửi lại cùng khóa: đơn đã nhận vẫn trả về được dù giờ bắt đầu đã qua.
			if err := ensureNotStarted(req.Quote, now); err != nil {
				return err
			}

			if err := s.checkRateLimits(ctx, ipHash, req.CustomerPhone, now); err != nil {
				return err
			}

			if err := s.bookings.RecordSubmission(ctx, ipHash, req.CustomerPhone, now); err != nil {
				return fmt.Errorf("record submission: %w", err)
			}
		}

		stay, err := priceStay(ctx, s.rooms, req.RoomSlug, req.Quote)
		if err != nil {
			return err
		}

		holdHours, err := s.holdHours(ctx)
		if err != nil {
			return err
		}

		code, err := newBookingCode()
		if err != nil {
			return err
		}

		hold := now.Add(time.Duration(holdHours) * time.Hour)
		booking = newBooking(code, stay, req, hold)

		id, err := s.bookings.InsertBooking(ctx, booking, stay.Quote.Lines)
		if err != nil {
			return err
		}
		booking.ID = id

		// Thông báo ghi cùng giao dịch với đơn: nếu đơn không lưu được thì không có email nào được xếp hàng.
		if err := s.enqueueBookingCreated(ctx, booking, actor == nil); err != nil {
			return err
		}

		if actor == nil {
			return nil
		}

		return s.recordCreateAudit(ctx, *actor, booking)
	})
	if err != nil {
		return models.Booking{}, err
	}

	return booking, nil
}

// enqueueBookingCreated xếp email báo đơn mới cho admin và, với đơn trên web, email xác nhận đã nhận cho khách.
func (s *bookingService) enqueueBookingCreated(ctx context.Context, booking models.Booking, fromCustomer bool) error {
	recipients, err := s.bookings.ListActiveAdminEmails(ctx)
	if err != nil {
		return fmt.Errorf("list admin emails: %w", err)
	}

	for _, notification := range adminBookingNotifications(booking, recipients) {
		if err := s.bookings.EnqueueNotification(ctx, notification); err != nil {
			return err
		}
	}

	if !fromCustomer {
		return nil
	}

	notification, ok := customerBookingNotification(booking, models.NotificationBookingReceivedCustomer, "")
	if !ok {
		return nil
	}

	return s.bookings.EnqueueNotification(ctx, notification)
}

// recordCreateAudit ghi ai tạo đơn và khi nào; không ghi thông tin khách vào nhật ký.
func (s *bookingService) recordCreateAudit(ctx context.Context, actor models.Admin, booking models.Booking) error {
	after, err := json.Marshal(map[string]any{
		"code":     booking.Code,
		"stayKind": booking.StayKind,
		"startAt":  booking.StartAt.UTC().Format(time.RFC3339),
		"endAt":    booking.EndAt.UTC().Format(time.RFC3339),
		"totalVnd": booking.TotalVND,
	})
	if err != nil {
		return fmt.Errorf("encode audit: %w", err)
	}

	return s.bookings.InsertAuditEvent(ctx, models.AuditEvent{
		AdminID:  actor.ID,
		Entity:   "booking",
		EntityID: booking.Code,
		Action:   "create",
		After:    after,
		At:       s.clock.Now(),
	})
}

func (s *bookingService) LookupBooking(ctx context.Context, code, phone string) (models.Booking, error) {
	booking, err := s.bookings.FindBookingByCodeAndPhone(ctx, code, strings.TrimSpace(phone))
	if err != nil {
		return models.Booking{}, fmt.Errorf("lookup booking: %w", err)
	}

	return booking, nil
}

// checkRateLimits trả models.ErrRateLimited khi IP gửi quá nhiều trong một giờ, số điện thoại gửi quá nhiều
// trong một ngày, hoặc số điện thoại đang có quá nhiều đơn chờ duyệt.
func (s *bookingService) checkRateLimits(ctx context.Context, ipHash, phone string, now time.Time) error {
	byIP, err := s.bookings.CountSubmissionsByIP(ctx, ipHash, now.Add(-time.Hour))
	if err != nil {
		return fmt.Errorf("count by ip: %w", err)
	}

	if byIP >= maxSubmissionsPerIPPerHour {
		return fmt.Errorf("ip vượt giới hạn: %w", models.ErrRateLimited)
	}

	byPhone, err := s.bookings.CountSubmissionsByPhone(ctx, phone, now.Add(-24*time.Hour))
	if err != nil {
		return fmt.Errorf("count by phone: %w", err)
	}

	if byPhone >= maxSubmissionsPerPhonePerDay {
		return fmt.Errorf("số điện thoại vượt giới hạn trong ngày: %w", models.ErrRateLimited)
	}

	pending, err := s.bookings.CountPendingBookingsByPhone(ctx, phone)
	if err != nil {
		return fmt.Errorf("count pending: %w", err)
	}

	if pending >= maxPendingPerPhone {
		return fmt.Errorf("số điện thoại có quá nhiều đơn chờ: %w", models.ErrRateLimited)
	}

	return nil
}

func (s *bookingService) holdHours(ctx context.Context) (int, error) {
	settings, err := s.rooms.ListSettings(ctx)
	if err != nil {
		return 0, fmt.Errorf("get hold settings: %w", err)
	}

	return settingInt(settings, "hold_hours")
}

// hashIP băm IP bằng HMAC với khóa bí mật, để không đảo ngược được IP từ database.
func (s *bookingService) hashIP(ip string) string {
	mac := hmac.New(sha256.New, s.ipSecret)
	mac.Write([]byte(ip))

	return hex.EncodeToString(mac.Sum(nil))
}

// newBooking dựng đơn chờ duyệt từ giá đã báo và yêu cầu của khách.
func newBooking(code string, stay stayQuote, req models.BookingRequest, hold time.Time) models.Booking {
	booking := models.Booking{
		Code:           code,
		RoomID:         stay.RoomID,
		StayKind:       stay.Quote.Kind,
		StartAt:        stay.StartAt,
		EndAt:          stay.EndAt,
		Guests:         req.Guests,
		CustomerName:   req.CustomerName,
		CustomerPhone:  req.CustomerPhone,
		CustomerEmail:  req.CustomerEmail,
		Note:           req.Note,
		TotalVND:       stay.Quote.Total,
		Status:         models.BookingPending,
		IdempotencyKey: req.IdempotencyKey,
		HoldExpiresAt:  &hold,
	}

	if stay.Quote.Kind != models.StayHour {
		booking.CheckIn = stay.Quote.CheckIn
		booking.CheckOut = stay.Quote.CheckOut
		booking.BookingDate = stay.Quote.CheckIn
	} else {
		booking.BookingDate = stay.Quote.Date
		booking.StartHour = stay.Quote.StartHour
		booking.Hours = stay.Quote.Hours
	}

	return booking
}

// sameRequest cho biết đơn cũ có cùng nội dung với yêu cầu gửi lại không. Dùng để phân biệt gửi lại
// (trả đơn cũ) với dùng lại khóa cho yêu cầu khác (409).
func sameRequest(existing models.Booking, roomID uuid.UUID, req models.BookingRequest) bool {
	if existing.RoomID != roomID || existing.StayKind != req.Quote.Kind {
		return false
	}

	if existing.Guests != req.Guests || existing.CustomerName != req.CustomerName ||
		existing.CustomerPhone != req.CustomerPhone || existing.CustomerEmail != req.CustomerEmail ||
		existing.Note != req.Note {
		return false
	}

	if req.Quote.Kind == models.StayOvernight {
		return dayOf(existing.BookingDate).Equal(dayOf(req.Quote.Date))
	}

	if req.Quote.Kind == models.StayNight {
		return dayOf(existing.CheckIn).Equal(dayOf(req.Quote.CheckIn)) &&
			dayOf(existing.CheckOut).Equal(dayOf(req.Quote.CheckOut))
	}

	return dayOf(existing.BookingDate).Equal(dayOf(req.Quote.Date)) &&
		existing.StartHour == req.Quote.StartHour && existing.Hours == req.Quote.Hours
}

// newBookingCode tạo mã đơn HH-XXXXXX từ nguồn ngẫu nhiên an toàn.
func newBookingCode() (string, error) {
	buf := make([]byte, 6)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("random code: %w", err)
	}

	out := make([]byte, len(buf))
	for i, b := range buf {
		out[i] = codeAlphabet[int(b)%len(codeAlphabet)]
	}

	return "HH-" + string(out), nil
}
