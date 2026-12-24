package routes_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/logs"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/routes"
)

type livenessFunc func(ctx context.Context) (api.GetLivenessResponseObject, error)

type stubHandlers struct {
	api.StrictServerInterface

	liveness livenessFunc
}

func (s stubHandlers) GetLiveness(
	ctx context.Context, _ api.GetLivenessRequestObject,
) (api.GetLivenessResponseObject, error) {
	return s.liveness(ctx)
}

func ok(context.Context) (api.GetLivenessResponseObject, error) {
	return api.GetLiveness200JSONResponse{HealthyJSONResponse: api.HealthyJSONResponse{Status: api.Ok}}, nil
}

func serve(
	ctx context.Context, t *testing.T, method, target string, liveness livenessFunc,
) (response *httptest.ResponseRecorder, logged string) {
	t.Helper()

	var output bytes.Buffer

	router, err := routes.New(stubHandlers{liveness: liveness}, rejectingAdmins{}, logs.New(&output, slog.LevelInfo))
	if err != nil {
		t.Fatalf("New() error = %v", err)
	}

	response = httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequestWithContext(ctx, method, target, nil))

	return response, output.String()
}

func TestRouterReportsProblems(t *testing.T) {
	t.Parallel()

	panics := func(context.Context) (api.GetLivenessResponseObject, error) { panic("secret") }
	fails := func(context.Context) (api.GetLivenessResponseObject, error) { return nil, errors.New("secret") }

	tests := map[string]struct {
		method, path string
		liveness     livenessFunc
		want         int
	}{
		"handler panic":           {http.MethodGet, "/livez", panics, http.StatusInternalServerError},
		"handler trả lỗi":         {http.MethodGet, "/livez", fails, http.StatusInternalServerError},
		"sai phương thức":         {http.MethodPost, "/livez", ok, http.StatusMethodNotAllowed},
		"đường dẫn không tồn tại": {http.MethodGet, "/missing", ok, http.StatusNotFound},
		"thừa dấu gạch chéo":      {http.MethodGet, "/livez/", ok, http.StatusNotFound},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			response, _ := serve(t.Context(), t, test.method, test.path, test.liveness)
			if response.Code != test.want {
				t.Errorf("status = %d, want %d", response.Code, test.want)
			}

			if got := response.Header().Get("Content-Type"); got != "application/problem+json" {
				t.Errorf("Content-Type = %q", got)
			}

			if strings.Contains(response.Body.String(), "secret") {
				t.Errorf("body leaks internal error: %s", response.Body)
			}
		})
	}
}

func TestRequestIDLinksResponseAndLogs(t *testing.T) {
	t.Parallel()

	response, logged := serve(t.Context(), t, http.MethodGet, "/missing?phone=0900000000", ok)

	var problem api.Problem
	if err := json.Unmarshal(response.Body.Bytes(), &problem); err != nil {
		t.Fatalf("decode problem: %v", err)
	}

	id := response.Header().Get("X-Request-Id")
	if id == "" || problem.RequestId == nil || *problem.RequestId != id || !strings.Contains(logged, id) {
		t.Errorf("request id differs: header %q, body %s, logs %s", id, response.Body, logged)
	}

	if strings.Contains(logged, "0900000000") {
		t.Errorf("logs contain query string: %s", logged)
	}
}

func TestHandlerSeesClientDisconnect(t *testing.T) {
	t.Parallel()

	ctx, cancel := context.WithCancel(t.Context())
	cancel()

	var got error

	serve(ctx, t, http.MethodGet, "/livez", func(ctx context.Context) (api.GetLivenessResponseObject, error) {
		got = ctx.Err()

		return ok(ctx)
	})

	if !errors.Is(got, context.Canceled) {
		t.Errorf("handler context error = %v, want %v", got, context.Canceled)
	}
}

// failingBranches trả lỗi nghiệp vụ cho một endpoint có thật trong hợp đồng.
type failingBranches struct {
	api.StrictServerInterface

	err error
}

func (f failingBranches) ListBranches(
	context.Context, api.ListBranchesRequestObject,
) (api.ListBranchesResponseObject, error) {
	return nil, f.err
}

func TestRouterMapsBusinessErrors(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		err  error
		want int
	}{
		"không tìm thấy":           {fmt.Errorf("list branches: %w", models.ErrNotFound), http.StatusNotFound},
		"trùng lịch":               {fmt.Errorf("insert: %w", models.ErrConflict), http.StatusConflict},
		"lỗi chưa biết vẫn là 500": {errors.New("secret detail"), http.StatusInternalServerError},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			var output bytes.Buffer

			router, err := routes.New(failingBranches{err: test.err}, rejectingAdmins{}, logs.New(&output, slog.LevelInfo))
			if err != nil {
				t.Fatalf("New() error = %v", err)
			}

			response := httptest.NewRecorder()
			router.ServeHTTP(response, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/api/v1/branches", nil))

			if response.Code != test.want {
				t.Errorf("status = %d, want %d", response.Code, test.want)
			}

			if test.want == http.StatusInternalServerError && strings.Contains(response.Body.String(), "secret") {
				t.Error("body lộ chi tiết lỗi nội bộ")
			}
		})
	}
}
