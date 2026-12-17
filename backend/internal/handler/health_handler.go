package handler

import (
	"context"
	"errors"
	"log/slog"
	"net/http"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/problem"
	"happy-home/backend/internal/service"
)

// HealthHandler trả lời các endpoint trạng thái.
type HealthHandler struct {
	service service.HealthService
	logger  *slog.Logger
}

// NewHealthHandler tạo HealthHandler.
func NewHealthHandler(healthService service.HealthService, logger *slog.Logger) *HealthHandler {
	return &HealthHandler{service: healthService, logger: logger}
}

// GetLiveness không kiểm tra phụ thuộc: database hỏng không phải lý do để khởi động lại server.
func (h *HealthHandler) GetLiveness(
	_ context.Context, _ api.GetLivenessRequestObject,
) (api.GetLivenessResponseObject, error) {
	return api.GetLiveness200JSONResponse{HealthyJSONResponse: api.HealthyJSONResponse{Status: api.Ok}}, nil
}

// GetReadiness trả về 503 khi database không phản hồi.
func (h *HealthHandler) GetReadiness(
	ctx context.Context, _ api.GetReadinessRequestObject,
) (api.GetReadinessResponseObject, error) {
	err := h.service.CheckReadiness(ctx)
	if errors.Is(err, models.ErrDatabaseUnavailable) {
		h.logger.WarnContext(ctx, "readiness check failed", slog.Any("error", err))

		body := problem.New(ctx, http.StatusServiceUnavailable, "Không kết nối được database")

		return api.GetReadiness503ApplicationProblemPlusJSONResponse{
			ServiceUnavailableApplicationProblemPlusJSONResponse: api.ServiceUnavailableApplicationProblemPlusJSONResponse(body),
		}, nil
	}

	if err != nil {
		return nil, err
	}

	return api.GetReadiness200JSONResponse{HealthyJSONResponse: api.HealthyJSONResponse{Status: api.Ok}}, nil
}
