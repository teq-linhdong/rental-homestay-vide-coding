package service

import (
	"fmt"
	"strings"
	"time"

	"happy-home/backend/internal/models"
)

// vietnamZone trả múi giờ hiển thị của dự án. Việt Nam không có giờ mùa hè, nên múi giờ cố định +7 là đủ
// và không cần đọc tzdata trong container.
func vietnamZone() *time.Location {
	return time.FixedZone("Asia/Ho_Chi_Minh", 7*60*60)
}

// statusNotificationKind trả loại email gửi cho khách khi đơn đổi sang trạng thái đích; false nếu trạng thái đó không gửi.
func statusNotificationKind(to string) (string, bool) {
	switch to {
	case models.BookingConfirmed:
		return models.NotificationBookingConfirmed, true
	case models.BookingRejected:
		return models.NotificationBookingRejected, true
	case models.BookingCancelled:
		return models.NotificationBookingCancelled, true
	case models.BookingCompleted:
		return models.NotificationBookingCompleted, true
	case models.BookingExpired:
		return models.NotificationBookingExpired, true
	default:
		return "", false
	}
}

// adminBookingNotifications tạo email báo đơn mới cho mọi admin đang hoạt động.
func adminBookingNotifications(booking models.Booking, recipients []string) []models.Notification {
	subject := fmt.Sprintf("[Happy Home] Đơn mới %s, %s", booking.Code, booking.RoomName)
	body := strings.Join([]string{
		"Có đơn mới cần duyệt.",
		"",
		"Mã đơn: " + booking.Code,
		"Phòng: " + booking.RoomName,
		"Thời gian: " + stayDescription(booking),
		fmt.Sprintf("Số khách: %d", booking.Guests),
		"Khách: " + booking.CustomerName + " · " + booking.CustomerPhone,
		fmt.Sprintf("Tổng tiền: %s đ", formatVND(booking.TotalVND)),
		"",
		"Đăng nhập khu quản trị để xác nhận hoặc từ chối đơn.",
	}, "\n")

	notifications := make([]models.Notification, 0, len(recipients))
	for _, recipient := range recipients {
		notifications = append(notifications, models.Notification{
			BookingID: booking.ID,
			Recipient: recipient,
			Kind:      models.NotificationBookingReceivedAdmin,
			Subject:   subject,
			Body:      body,
		})
	}

	return notifications
}

// customerBookingNotification tạo email cho khách khi đơn được nhận hoặc đổi trạng thái.
// Đơn không có email khách (đơn admin tạo qua điện thoại) thì không có thông báo; reason chỉ dùng khi từ chối hoặc hủy.
func customerBookingNotification(booking models.Booking, kind, reason string) (models.Notification, bool) {
	if booking.CustomerEmail == "" {
		return models.Notification{}, false
	}

	subject, intro := customerCopy(booking.Code, kind)
	lines := []string{
		"Xin chào " + booking.CustomerName + ",",
		"",
		intro,
		"",
		"Mã đơn: " + booking.Code,
		"Phòng: " + booking.RoomName,
		"Thời gian: " + stayDescription(booking),
	}
	if reason != "" {
		lines = append(lines, "Lý do: "+reason)
	}
	lines = append(lines, "", "Happy Home")

	return models.Notification{
		BookingID: booking.ID,
		Recipient: booking.CustomerEmail,
		Kind:      kind,
		Subject:   subject,
		Body:      strings.Join(lines, "\n"),
	}, true
}

func customerCopy(code, kind string) (subject, intro string) {
	switch kind {
	case models.NotificationBookingReceivedCustomer:
		return "[Happy Home] Đã nhận đơn " + code, "Chúng tôi đã nhận đơn đặt phòng của bạn và sẽ xác nhận sớm."
	case models.NotificationBookingConfirmed:
		return "[Happy Home] Đơn " + code + " đã được xác nhận", "Đơn đặt phòng của bạn đã được xác nhận. Hẹn gặp bạn."
	case models.NotificationBookingRejected:
		return "[Happy Home] Đơn " + code + " chưa được xác nhận", "Rất tiếc, chúng tôi chưa thể xác nhận đơn đặt phòng này."
	case models.NotificationBookingCancelled:
		return "[Happy Home] Đơn " + code + " đã hủy", "Đơn đặt phòng của bạn đã được hủy."
	case models.NotificationBookingExpired:
		return "[Happy Home] Đơn " + code + " đã hết hạn", "Đơn đặt phòng của bạn đã hết hạn giữ chỗ vì chưa được xác nhận, nên phòng đã được nhả. Bạn có thể đặt lại trên Happy Home."
	default:
		return "[Happy Home] Cảm ơn bạn đã lưu trú, đơn " + code, "Cảm ơn bạn đã chọn Happy Home. Hẹn gặp lại bạn."
	}
}

// stayDescription mô tả thời gian lưu trú theo ngày hiển thị ở múi giờ Việt Nam.
func stayDescription(booking models.Booking) string {
	if booking.StayKind == models.StayHour {
		date := booking.BookingDate.In(vietnamZone()).Format("02/01/2006")

		return fmt.Sprintf("%s, từ %02d:00, %d giờ", date, booking.StartHour, booking.Hours)
	}

	if booking.StayKind == models.StayOvernight {
		date := booking.BookingDate.In(vietnamZone()).Format("02/01/2006")

		return fmt.Sprintf("combo đêm %s, từ %02d:00 đến %02d:00 hôm sau", date, overnightStartHour, overnightEndHour)
	}

	checkIn := booking.CheckIn.In(vietnamZone()).Format("02/01/2006")
	checkOut := booking.CheckOut.In(vietnamZone()).Format("02/01/2006")

	return fmt.Sprintf("nhận phòng %s, trả phòng %s", checkIn, checkOut)
}

// formatVND ghi số tiền theo kiểu có dấu chấm ngăn nhóm nghìn, ví dụ 1.250.000.
func formatVND(amount int64) string {
	digits := fmt.Sprintf("%d", amount)
	var out []byte
	for i, c := range []byte(digits) {
		if i > 0 && (len(digits)-i)%3 == 0 {
			out = append(out, '.')
		}
		out = append(out, c)
	}

	return string(out)
}
