package middleware

import (
	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/clientip"
)

// ClientIP gắn IP của khách vào context. Gin chỉ tin RemoteAddr, vì routes không khai báo proxy đáng tin.
func ClientIP(c *gin.Context) {
	c.Request = c.Request.WithContext(clientip.NewContext(c.Request.Context(), c.ClientIP()))
	c.Next()
}
