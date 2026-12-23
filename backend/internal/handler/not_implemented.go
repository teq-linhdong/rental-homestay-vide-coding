package handler

import (
	"context"
	"net/http"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/problem"
)

// notImplemented tạo lỗi 501 theo định dạng chung, dùng cho tham số của hợp đồng chưa có xử lý thật.
func notImplemented(ctx context.Context) api.NotImplementedApplicationProblemPlusJSONResponse {
	return api.NotImplementedApplicationProblemPlusJSONResponse(problem.New(ctx, http.StatusNotImplemented, "Chưa triển khai"))
}
