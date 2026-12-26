package middleware

import (
	"errors"
	"log/slog"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/adminauth"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/problem"
	"happy-home/backend/internal/service"
)

const (
	adminPrefix = "/api/v1/admin"
	// adminLoginPath là đường dẫn đăng nhập. Chỉ đường này được gọi khi chưa có phiên.
	adminLoginPath = adminPrefix + "/session"
	// adminImageUploadRoute là route duy nhất nhận multipart/form-data thay cho JSON.
	adminImageUploadRoute = adminPrefix + "/rooms/:slug/images"
	// maxImageUploadBytes là giới hạn cả body tải ảnh: file 5 MB cộng phần đầu multipart và mô tả.
	maxImageUploadBytes = 5<<20 + 64<<10
)

// RequireAdmin bảo vệ mọi đường dẫn bắt đầu bằng /api/v1/admin. Mặc định từ chối:
// route admin mới được bảo vệ mà không cần khai báo thêm.
//
// Với yêu cầu ghi (POST, PUT, PATCH, DELETE) có body, bắt buộc Content-Type application/json. Cookie đặt SameSite=Strict,
// và form từ trang khác không gửi được JSON nếu không qua CORS, nên đây là lớp chống CSRF thứ hai.
// Ngoại lệ là tải ảnh phòng, nhận multipart/form-data: form từ trang khác gửi được kiểu này, nên route đó
// chỉ còn SameSite=Strict và kiểm tra Sec-Fetch-Site bảo vệ.
// Yêu cầu ghi không có body (ví dụ xác nhận đơn) không cần Content-Type, vì không có dữ liệu để hiểu sai.
func RequireAdmin(admins service.AdminService, logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		path := c.Request.URL.Path
		if path != adminPrefix && !strings.HasPrefix(path, adminPrefix+"/") {
			c.Next()

			return
		}

		if isWrite(c.Request.Method) && !isSameOrigin(c.GetHeader("Sec-Fetch-Site")) {
			problem.Write(c, logger, http.StatusForbidden, "Yêu cầu ghi từ trang khác bị từ chối")

			return
		}

		isUpload := c.Request.Method == http.MethodPost && c.FullPath() == adminImageUploadRoute

		if isWrite(c.Request.Method) && hasBody(c.Request) && !hasAllowedContentType(c.GetHeader("Content-Type"), isUpload) {
			problem.Write(c, logger, http.StatusUnsupportedMediaType, "Content-Type của yêu cầu không được hỗ trợ")

			return
		}

		if c.Request.Method == http.MethodPost && path == adminLoginPath {
			c.Next()

			return
		}

		token, err := c.Cookie(adminauth.CookieName)
		if err != nil || token == "" {
			problem.Write(c, logger, http.StatusUnauthorized, unauthorizedDetail)

			return
		}

		admin, err := admins.Authenticate(c.Request.Context(), token)
		if errors.Is(err, models.ErrUnauthorized) {
			problem.Write(c, logger, http.StatusUnauthorized, unauthorizedDetail)

			return
		}

		if err != nil {
			logger.ErrorContext(c.Request.Context(), "authenticate admin", slog.Any("error", err))
			problem.Write(c, logger, http.StatusInternalServerError, "")

			return
		}

		if isUpload {
			c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxImageUploadBytes)
		}

		c.Request = c.Request.WithContext(adminauth.NewContext(
			c.Request.Context(), adminauth.Session{Admin: admin, Token: token},
		))
		c.Next()
	}
}

const unauthorizedDetail = "Cần đăng nhập hoặc thông tin đăng nhập không đúng"

func isWrite(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

// isSameOrigin cho biết yêu cầu có đến từ chính trang hoặc không do trình duyệt đánh dấu (gọi từ máy chủ, công cụ).
// Trình duyệt luôn gửi Sec-Fetch-Site; giá trị cross-site hoặc same-site (ví dụ subdomain lạ) đều bị từ chối.
func isSameOrigin(secFetchSite string) bool {
	switch strings.TrimSpace(secFetchSite) {
	case "", "same-origin", "none":
		return true
	default:
		return false
	}
}

// hasBody cho biết yêu cầu có nội dung gửi kèm không. Độ dài không xác định (-1, chunked) coi là có body.
func hasBody(request *http.Request) bool {
	return request.Body != nil && request.Body != http.NoBody && request.ContentLength != 0
}

// hasAllowedContentType cho JSON ở mọi nơi, riêng tải ảnh chỉ nhận multipart/form-data.
func hasAllowedContentType(contentType string, isUpload bool) bool {
	mediaType, _, _ := strings.Cut(contentType, ";")
	mediaType = strings.TrimSpace(mediaType)

	if isUpload {
		return strings.EqualFold(mediaType, "multipart/form-data")
	}

	return strings.EqualFold(mediaType, "application/json")
}
