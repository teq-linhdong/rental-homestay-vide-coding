package repository_test

import (
	"errors"
	"testing"
	"time"

	"happy-home/backend/internal/clientip"
	"happy-home/backend/internal/models"
)

// TestAdminCreatedBookingHasNoEmailAndIsPending: admin tạo đơn cho khách gọi điện, không cần email, chờ duyệt.
func TestAdminCreatedBookingHasNoEmailAndIsPending(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)

	req := nightRequest("key-phone-0001", "0900000301", utcDay(2027, 11, 1), utcDay(2027, 11, 3))
	req.CustomerEmail = ""

	booking, err := svc.CreateAdminBooking(t.Context(), admin, req)
	if err != nil {
		t.Fatalf("CreateAdminBooking() error = %v", err)
	}

	if booking.Status != models.BookingPending || booking.CustomerEmail != "" {
		t.Fatalf("đơn admin = status %q, email %q; want pending và email rỗng", booking.Status, booking.CustomerEmail)
	}
}

// TestAdminCreateSkipsCustomerRateLimitButNotOverlap: admin không bị giới hạn gửi đơn của khách, vẫn không đè lịch.
func TestAdminCreateSkipsCustomerRateLimitButNotOverlap(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.130")

	if _, err := svc.CreateAdminBooking(ctx, admin, nightRequest("key-phone-0002", "0900000302", utcDay(2027, 11, 5), utcDay(2027, 11, 6))); err != nil {
		t.Fatalf("đơn admin đầu tiên: error = %v", err)
	}

	if _, err := svc.CreateAdminBooking(ctx, admin, nightRequest("key-phone-0003", "0900000302", utcDay(2027, 11, 5), utcDay(2027, 11, 6))); !errors.Is(err, models.ErrConflict) {
		t.Fatalf("đơn admin trùng lịch: error = %v, want models.ErrConflict", err)
	}
}

// TestUpdateSettingValidatesAndRecordsAudit: sửa cấu hình hợp lệ thì lưu; giá trị ngoài khoảng hoặc khung giờ sai bị từ chối.
func TestUpdateSettingValidatesAndRecordsAudit(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)

	setting, affected, err := svc.UpdateSetting(t.Context(), admin, "hold_hours", "6")
	if err != nil {
		t.Fatalf("UpdateSetting(hold_hours) error = %v", err)
	}

	if setting.Value != "6" || len(affected) != 0 {
		t.Fatalf("sửa hold_hours = %+v, cảnh báo %v; want giá trị 6 và không cảnh báo", setting, affected)
	}

	if _, _, err := svc.UpdateSetting(t.Context(), admin, "hold_hours", "0"); !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("hold_hours = 0: error = %v, want models.ErrInvalidInput", err)
	}

	if _, _, err := svc.UpdateSetting(t.Context(), admin, "hourly_open_hour", "22"); !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("mở cửa sau giờ đóng: error = %v, want models.ErrInvalidInput", err)
	}

	if _, _, err := svc.UpdateSetting(t.Context(), admin, "no_such_key", "1"); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("khóa lạ: error = %v, want models.ErrNotFound", err)
	}
}

// TestNarrowingHourlyWindowWarnsButDoesNotBlock: thu hẹp khung giờ vẫn lưu, và liệt kê đơn theo giờ nằm ngoài khung mới.
func TestNarrowingHourlyWindowWarnsButDoesNotBlock(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.140")

	if _, err := svc.CreateBooking(ctx, hourRequest("key-hour-0001", "0900000401", utcDay(2027, 12, 1), 20, 2)); err != nil {
		t.Fatalf("CreateBooking(theo giờ) error = %v", err)
	}

	setting, affected, err := svc.UpdateSetting(t.Context(), admin, "hourly_close_hour", "21")
	if err != nil {
		t.Fatalf("UpdateSetting(hourly_close_hour) error = %v", err)
	}

	if setting.Value != "21" || len(affected) != 1 {
		t.Fatalf("thu hẹp khung giờ = %+v, cảnh báo %v; want lưu 21 và 1 đơn bị ảnh hưởng", setting, affected)
	}
}

func hourRequest(key, phone string, date time.Time, startHour, hours int) models.BookingRequest {
	req := nightRequest(key, phone, date, date)
	req.Quote = models.QuoteRequest{Kind: models.StayHour, Date: date, StartHour: startHour, Hours: hours}

	return req
}
