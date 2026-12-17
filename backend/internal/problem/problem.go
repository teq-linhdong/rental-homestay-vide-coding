// Package problem tạo và gửi lỗi HTTP theo định dạng chung (RFC 9457).
package problem

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/requestid"
)

// New tạo nội dung lỗi theo RFC 9457. detail được hiển thị cho client, không đưa lỗi nội bộ vào đây.
func New(ctx context.Context, status int, detail string) api.Problem {
	body := api.Problem{
		Type:   "about:blank",
		Title:  http.StatusText(status),
		Status: int32(status), //nolint:gosec // mã HTTP luôn nằm trong int32
	}

	if detail != "" {
		body.Detail = &detail
	}

	if id := requestid.FromContext(ctx); id != "" {
		body.RequestId = &id
	}

	return body
}

// Write dừng chuỗi middleware và trả lỗi theo định dạng chung.
func Write(c *gin.Context, logger *slog.Logger, status int, detail string) {
	c.Abort()

	// Response đã gửi một phần thì không thể đổi thành lỗi nữa.
	if c.Writer.Written() {
		return
	}

	c.Header("Content-Type", "application/problem+json")
	c.Status(status)

	if err := json.NewEncoder(c.Writer).Encode(New(c.Request.Context(), status, detail)); err != nil {
		logger.WarnContext(c.Request.Context(), "write problem response", slog.Any("error", err))
	}
}
