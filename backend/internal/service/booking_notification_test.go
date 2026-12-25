package service

import (
	"strings"
	"testing"
	"time"

	"happy-home/backend/internal/models"
)

func notifyBooking() models.Booking {
	return models.Booking{
		ID: 9, Code: "HH-ABC123", RoomName: "P.201 Ban Công", StayKind: models.StayNight,
		CheckIn:      time.Date(2027, 1, 2, 0, 0, 0, 0, time.UTC),
		CheckOut:     time.Date(2027, 1, 4, 0, 0, 0, 0, time.UTC),
		CustomerName: "Nguyễn Văn A", CustomerPhone: "0900000001",
		CustomerEmail: "khach@example.com", Guests: 2, TotalVND: 1250000, Status: models.BookingPending,
	}
}

// Test này kiểm tra đơn không có email khách (đơn admin tạo qua điện thoại) không sinh thông báo cho khách.
func TestCustomerNotificationSkippedWithoutEmail(t *testing.T) {
	booking := notifyBooking()
	booking.CustomerEmail = ""

	if _, ok := customerBookingNotification(booking, models.NotificationBookingConfirmed, ""); ok {
		t.Fatal("customerBookingNotification() ok = true cho đơn không có email, muốn false")
	}
}

// Test này kiểm tra email từ chối có lý do do admin nhập, và số tiền ghi theo kiểu Việt Nam.
func TestRejectionEmailCarriesReasonAndFormattedTotal(t *testing.T) {
	notification, ok := customerBookingNotification(notifyBooking(), models.NotificationBookingRejected, "Phòng đang sửa chữa")
	if !ok {
		t.Fatal("customerBookingNotification() ok = false, muốn true")
	}
	if notification.Recipient != "khach@example.com" || notification.Kind != models.NotificationBookingRejected {
		t.Errorf("người nhận/loại = %q/%q, muốn khách và booking_rejected", notification.Recipient, notification.Kind)
	}
	if !strings.Contains(notification.Body, "Lý do: Phòng đang sửa chữa") {
		t.Errorf("nội dung thiếu lý do từ chối:\n%s", notification.Body)
	}

	admin := adminBookingNotifications(notifyBooking(), []string{"a@example.com", "b@example.com"})
	if len(admin) != 2 {
		t.Fatalf("số thông báo cho admin = %d, muốn 2 (mỗi admin một email)", len(admin))
	}
	if !strings.Contains(admin[0].Body, "Tổng tiền: 1.250.000 đ") {
		t.Errorf("tổng tiền không đúng định dạng:\n%s", admin[0].Body)
	}
}

// Test này kiểm tra ngày lưu trú hiển thị theo giờ Việt Nam, không theo UTC.
func TestStayDescriptionUsesVietnamTime(t *testing.T) {
	booking := notifyBooking()
	booking.StayKind = models.StayHour
	booking.BookingDate = time.Date(2027, 1, 2, 20, 0, 0, 0, time.UTC) // 03/01/2027 03:00 giờ Việt Nam
	booking.StartHour = 9
	booking.Hours = 3

	if got := stayDescription(booking); got != "03/01/2027, từ 09:00, 3 giờ" {
		t.Errorf("stayDescription() = %q, muốn ngày theo giờ Việt Nam", got)
	}
}
