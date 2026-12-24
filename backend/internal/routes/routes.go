// Package routes tạo router và gắn middleware. Route được sinh từ openapi.yaml.
package routes

import (
	"fmt"
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/middleware"
	"happy-home/backend/internal/problem"
	"happy-home/backend/internal/service"
)

// New nối các handler theo hợp đồng API với middleware dùng chung. Mọi đường dẫn /api/v1/admin đều qua RequireAdmin.
func New(handlers api.StrictServerInterface, admins service.AdminService, logger *slog.Logger) (http.Handler, error) {
	gin.SetMode(gin.ReleaseMode)

	router := gin.New()
	router.HandleMethodNotAllowed = true
	router.RedirectTrailingSlash = false
	// Handler nhận gin.Context dưới dạng context.Context. Thiếu tùy chọn này thì việc client ngắt kết nối
	// không hủy được truy vấn database, và request ID cũng không đọc được.
	router.ContextWithFallback = true

	// Không tin header X-Forwarded-For cho đến khi biết rõ proxy đứng trước.
	if err := router.SetTrustedProxies(nil); err != nil {
		return nil, fmt.Errorf("set trusted proxies: %w", err)
	}

	router.Use(
		middleware.RequestID, middleware.ClientIP, middleware.Logger(logger), middleware.Recovery(logger),
		middleware.RequireAdmin(admins, logger),
	)
	router.NoRoute(func(c *gin.Context) { problem.Write(c, logger, http.StatusNotFound, "") })
	router.NoMethod(func(c *gin.Context) { problem.Write(c, logger, http.StatusMethodNotAllowed, "") })

	badRequest := func(c *gin.Context, err error) {
		logger.InfoContext(c.Request.Context(), "invalid request", slog.Any("error", err))
		problem.Write(c, logger, http.StatusBadRequest, "Yêu cầu không hợp lệ")
	}
	internalError := func(c *gin.Context, err error) {
		logger.ErrorContext(c.Request.Context(), "request failed", slog.Any("error", err))
		problem.Write(c, logger, http.StatusInternalServerError, "")
	}

	// Lỗi nghiệp vụ đã biết đổi sang mã HTTP tương ứng, lỗi còn lại vẫn là 500.
	handlerError := func(c *gin.Context, err error) {
		status, detail, ok := problem.StatusFor(err)
		if !ok {
			internalError(c, err)

			return
		}

		logger.InfoContext(c.Request.Context(), "business error", slog.Any("error", err), slog.Int("status", status))
		problem.Write(c, logger, status, detail)
	}

	strict := api.NewStrictHandlerWithOptions(handlers, nil, api.StrictGinServerOptions{
		RequestErrorHandlerFunc:  badRequest,
		HandlerErrorFunc:         handlerError,
		ResponseErrorHandlerFunc: internalError,
	})
	api.RegisterHandlersWithOptions(router, strict, api.GinServerOptions{
		ErrorHandler: func(c *gin.Context, err error, _ int) { badRequest(c, err) },
	})

	return router, nil
}
