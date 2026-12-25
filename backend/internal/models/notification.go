package models

// Loại thông báo email, khớp cột kind của bảng notifications.
const (
	NotificationBookingReceivedAdmin    = "booking_received_admin"
	NotificationBookingReceivedCustomer = "booking_received_customer"
	NotificationBookingConfirmed        = "booking_confirmed"
	NotificationBookingRejected         = "booking_rejected"
	NotificationBookingCancelled        = "booking_cancelled"
	NotificationBookingCompleted        = "booking_completed"
	NotificationBookingExpired          = "booking_expired"
)

// Notification là một email đã xếp hàng để gửi. Nội dung chỉ là chữ, không có HTML.
type Notification struct {
	ID        int64
	BookingID int64
	Recipient string
	Kind      string
	Subject   string
	Body      string
	Attempts  int
}
