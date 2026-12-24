package problem

import (
	"errors"
	"net/http"

	"happy-home/backend/internal/models"
)

// StatusFor đổi lỗi nghiệp vụ sang mã HTTP và thông điệp hiển thị cho client.
// Đây là nơi duy nhất làm việc đổi này. Lỗi chưa biết trả về ok = false, và bên gọi trả 500 mà không lộ chi tiết.
func StatusFor(err error) (status int, detail string, ok bool) {
	switch {
	case errors.Is(err, models.ErrInvalidInput):
		return http.StatusBadRequest, "Yêu cầu không hợp lệ", true
	case errors.Is(err, models.ErrUnauthorized):
		return http.StatusUnauthorized, "Cần đăng nhập hoặc thông tin đăng nhập không đúng", true
	case errors.Is(err, models.ErrNotFound):
		return http.StatusNotFound, "Không tìm thấy", true
	case errors.Is(err, models.ErrInvalidTransition):
		return http.StatusConflict, "Đơn không ở trạng thái cho phép thao tác này", true
	case errors.Is(err, models.ErrConflict):
		return http.StatusConflict, "Dữ liệu đã thay đổi hoặc đã có người đặt", true
	case errors.Is(err, models.ErrRateLimited):
		return http.StatusTooManyRequests, "Bạn đã gửi quá nhiều yêu cầu, vui lòng thử lại sau", true
	case errors.Is(err, models.ErrDatabaseUnavailable):
		return http.StatusServiceUnavailable, "Không kết nối được database", true
	default:
		return 0, "", false
	}
}
