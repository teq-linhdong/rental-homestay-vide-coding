// Package middleware chứa các bước xử lý chung chạy trước và sau handler.
package middleware

import (
	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/requestid"
)

// RequestID gắn mã riêng cho mỗi request, vào context và header trả về.
func RequestID(c *gin.Context) {
	ctx, id := requestid.NewContext(c.Request.Context())
	c.Request = c.Request.WithContext(ctx)
	c.Header("X-Request-Id", id)
	c.Next()
}
