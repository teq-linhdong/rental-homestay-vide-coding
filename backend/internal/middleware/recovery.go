package middleware

import (
	"log/slog"
	"net/http"
	"runtime/debug"

	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/problem"
)

// Recovery thay cho gin.Recovery để lỗi trả về và log theo đúng định dạng chung.
func Recovery(logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			recovered := recover()
			if recovered == nil {
				return
			}

			if recovered == http.ErrAbortHandler { //nolint:errorlint // net/http yêu cầu so sánh trực tiếp
				panic(recovered)
			}

			logger.ErrorContext(c.Request.Context(), "panic",
				slog.Any("error", recovered), slog.String("stack", string(debug.Stack())))
			problem.Write(c, logger, http.StatusInternalServerError, "")
		}()

		c.Next()
	}
}
