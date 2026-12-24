package handler_test

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/routes"
	"happy-home/backend/internal/service"
)

// unusedAdmins không được gọi trong test sức khỏe: mọi yêu cầu đều không có phiên.
type unusedAdmins struct {
	service.AdminService
}

func (unusedAdmins) Authenticate(context.Context, string) (models.Admin, error) {
	return models.Admin{}, models.ErrUnauthorized
}

type checkFunc func() error

func (f checkFunc) CheckReadiness(context.Context) error { return f() }

func get(t *testing.T, path string, check checkFunc) *httptest.ResponseRecorder {
	t.Helper()

	logger := slog.New(slog.DiscardHandler)

	router, err := routes.New(handler.Handlers{HealthHandler: handler.NewHealthHandler(check, logger)}, unusedAdmins{}, logger)
	if err != nil {
		t.Fatalf("routes.New() error = %v", err)
	}

	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, httptest.NewRequestWithContext(t.Context(), http.MethodGet, path, nil))

	return recorder
}

func TestHealthEndpoints(t *testing.T) {
	t.Parallel()

	healthy := checkFunc(func() error { return nil })
	databaseDown := checkFunc(func() error { return models.ErrDatabaseUnavailable })
	unexpected := checkFunc(func() error { return errors.New("secret internal detail") })

	tests := map[string]struct {
		path       string
		check      checkFunc
		wantStatus int
	}{
		"livez khi bình thường":        {"/livez", healthy, http.StatusOK},
		"livez khi database hỏng":      {"/livez", databaseDown, http.StatusOK},
		"readyz khi bình thường":       {"/readyz", healthy, http.StatusOK},
		"readyz khi database hỏng":     {"/readyz", databaseDown, http.StatusServiceUnavailable},
		"readyz khi lỗi ngoài dự kiến": {"/readyz", unexpected, http.StatusInternalServerError},
		"đường dẫn không tồn tại":      {"/missing", healthy, http.StatusNotFound},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			response := get(t, test.path, test.check)
			if response.Code != test.wantStatus {
				t.Fatalf("status = %d, want %d", response.Code, test.wantStatus)
			}

			if strings.Contains(response.Body.String(), "secret") {
				t.Errorf("body leaks internal error: %s", response.Body)
			}

			if test.wantStatus == http.StatusOK {
				return
			}

			if got := response.Header().Get("Content-Type"); got != "application/problem+json" {
				t.Errorf("Content-Type = %q", got)
			}

			var problem api.Problem
			if err := json.Unmarshal(response.Body.Bytes(), &problem); err != nil {
				t.Fatalf("decode problem: %v", err)
			}

			if int(problem.Status) != test.wantStatus || problem.RequestId == nil {
				t.Errorf("problem = %+v, want status %d with a request id", problem, test.wantStatus)
			}
		})
	}
}
