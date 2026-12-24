package routes_test

import (
	"bytes"
	"context"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"happy-home/backend/internal/adminauth"
	"happy-home/backend/internal/api"
	"happy-home/backend/internal/logs"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/routes"
	"happy-home/backend/internal/service"
)

// rejectingAdmins luôn coi token là không hợp lệ, như khi khách chưa đăng nhập.
type rejectingAdmins struct {
	service.AdminService
}

func (rejectingAdmins) Authenticate(context.Context, string) (models.Admin, error) {
	return models.Admin{}, models.ErrUnauthorized
}

// acceptingAdmins nhận mọi token và coi đó là một admin.
type acceptingAdmins struct {
	service.AdminService
}

func (acceptingAdmins) Authenticate(context.Context, string) (models.Admin, error) {
	return models.Admin{ID: 1, Email: "admin@example.com"}, nil
}

// adminStub chỉ có đăng nhập và thông tin tài khoản; các endpoint khác không được gọi trong các test này.
type adminStub struct {
	api.StrictServerInterface

	loginCalls int
}

func (s *adminStub) GetAdminMe(
	context.Context, api.GetAdminMeRequestObject,
) (api.GetAdminMeResponseObject, error) {
	return api.GetAdminMe200JSONResponse{Email: "admin@example.com"}, nil
}

func (s *adminStub) CreateAdminSession(
	context.Context, api.CreateAdminSessionRequestObject,
) (api.CreateAdminSessionResponseObject, error) {
	s.loginCalls++

	return api.CreateAdminSession204Response{}, nil
}

type adminRoute struct {
	method, target string
}

// adminRoutes là mọi đường dẫn quản trị, kèm route chưa tồn tại để kiểm tra việc mặc định từ chối.
func adminRoutes() []adminRoute {
	return []adminRoute{
		{http.MethodGet, "/api/v1/admin/me"},
		{http.MethodDelete, "/api/v1/admin/session"},
		{http.MethodGet, "/api/v1/admin/chua-co-route"},
		{http.MethodPost, "/api/v1/admin/chua-co-route"},
	}
}

func serveAdmin(
	t *testing.T, admins service.AdminService, handlers api.StrictServerInterface,
	method, target, contentType, cookie, body string,
) *httptest.ResponseRecorder {
	t.Helper()

	var output bytes.Buffer

	router, err := routes.New(handlers, admins, logs.New(&output, slog.LevelInfo))
	if err != nil {
		t.Fatalf("routes.New() error = %v", err)
	}

	request := httptest.NewRequestWithContext(t.Context(), method, target, bytes.NewBufferString(body))
	if contentType != "" {
		request.Header.Set("Content-Type", contentType)
	}

	if cookie != "" {
		request.Header.Set("Cookie", adminauth.CookieName+"="+cookie)
	}

	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)

	return response
}

func TestAdminRoutesRejectRequestsWithoutSession(t *testing.T) {
	t.Parallel()

	for _, route := range adminRoutes() {
		t.Run(route.method+" "+route.target, func(t *testing.T) {
			t.Parallel()

			response := serveAdmin(t, rejectingAdmins{}, &adminStub{},
				route.method, route.target, "application/json", "", "")

			if response.Code != http.StatusUnauthorized {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusUnauthorized)
			}
		})
	}
}

func TestAdminRoutesRejectInvalidSessionToken(t *testing.T) {
	t.Parallel()

	response := serveAdmin(t, rejectingAdmins{}, &adminStub{},
		http.MethodGet, "/api/v1/admin/me", "", "token-cu-da-het-han", "")

	if response.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusUnauthorized)
	}
}

func TestAdminRoutesAcceptValidSession(t *testing.T) {
	t.Parallel()

	response := serveAdmin(t, acceptingAdmins{}, &adminStub{},
		http.MethodGet, "/api/v1/admin/me", "", "token-hop-le", "")

	if response.Code == http.StatusUnauthorized {
		t.Fatalf("status = %d, want the request to pass authentication", response.Code)
	}
}

func TestAdminLoginIsReachableWithoutSession(t *testing.T) {
	t.Parallel()

	stub := &adminStub{}
	body := `{"email":"admin@example.com","password":"mat-khau"}`

	response := serveAdmin(t, rejectingAdmins{}, stub,
		http.MethodPost, "/api/v1/admin/session", "application/json", "", body)

	if response.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusNoContent)
	}

	if stub.loginCalls != 1 {
		t.Fatalf("login handler calls = %d, want 1", stub.loginCalls)
	}
}

func TestAdminWritesRequireJSONContentType(t *testing.T) {
	t.Parallel()

	stub := &adminStub{}
	body := `{"email":"admin@example.com","password":"mat-khau"}`

	response := serveAdmin(t, rejectingAdmins{}, stub,
		http.MethodPost, "/api/v1/admin/session", "text/plain", "", body)

	if response.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusUnsupportedMediaType)
	}

	if stub.loginCalls != 0 {
		t.Fatalf("login handler calls = %d, want 0 when content type is rejected", stub.loginCalls)
	}
}
