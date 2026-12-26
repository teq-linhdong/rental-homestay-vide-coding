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

	loginCalls    int
	completeCalls int
}

// TestCompleteAdminBookingWithoutBodyReachesHandler: hoàn thành đơn gửi POST rỗng, không Content-Type,
// phải tới handler (không bị 415 hay 401 khi đã có phiên hợp lệ).
func TestCompleteAdminBookingWithoutBodyReachesHandler(t *testing.T) {
	t.Parallel()

	stub := &adminStub{}

	response := serveAdmin(t, acceptingAdmins{}, stub,
		http.MethodPost, "/api/v1/admin/bookings/HH-TEST01/complete", "", "token-hop-le", "")

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d (body: %s)", response.Code, http.StatusOK, response.Body.String())
	}

	if stub.completeCalls != 1 {
		t.Fatalf("complete handler calls = %d, want 1", stub.completeCalls)
	}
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

// CompleteAdminBooking ghi nhận lời gọi hoàn thành đơn; route này không có body nên không được bị 415.
func (s *adminStub) CompleteAdminBooking(
	context.Context, api.CompleteAdminBookingRequestObject,
) (api.CompleteAdminBookingResponseObject, error) {
	s.completeCalls++

	return api.CompleteAdminBooking200JSONResponse{Code: "HH-TEST01", Status: "completed"}, nil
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

// TestAdminWriteWithoutBodyDoesNotRequireContentType: thao tác đổi trạng thái như xác nhận đơn không có body,
// nên yêu cầu POST rỗng không được bị từ chối 415 chỉ vì thiếu Content-Type.
func TestAdminWriteWithoutBodyDoesNotRequireContentType(t *testing.T) {
	t.Parallel()

	response := serveAdmin(t, acceptingAdmins{}, &adminStub{},
		http.MethodPost, "/api/v1/admin/chua-co-route", "", "token-hop-le", "")

	if response.Code == http.StatusUnsupportedMediaType {
		t.Fatalf("status = %d, want the empty POST to pass the content type check", response.Code)
	}
}

// serveAdminWithHeaders giống serveAdmin nhưng cho đặt thêm header, dùng để giả lập request từ trang khác.
func serveAdminWithHeaders(
	t *testing.T, admins service.AdminService, method, target, cookie string, headers map[string]string,
) *httptest.ResponseRecorder {
	t.Helper()

	var output bytes.Buffer

	router, err := routes.New(&adminStub{}, admins, logs.New(&output, slog.LevelInfo))
	if err != nil {
		t.Fatalf("routes.New() error = %v", err)
	}

	request := httptest.NewRequestWithContext(t.Context(), method, target, http.NoBody)
	request.Header.Set("Cookie", adminauth.CookieName+"="+cookie)

	for key, value := range headers {
		request.Header.Set(key, value)
	}

	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)

	return response
}

// TestAdminWriteWithoutBodyFromOtherSiteIsRejected: POST rỗng không Content-Type từ trang khác không được qua,
// kể cả khi cookie phiên hợp lệ. Đây là lớp chống CSRF cho các thao tác không có body.
func TestAdminWriteWithoutBodyFromOtherSiteIsRejected(t *testing.T) {
	t.Parallel()

	for _, site := range []string{"cross-site", "same-site"} {
		t.Run(site, func(t *testing.T) {
			t.Parallel()

			response := serveAdminWithHeaders(t, acceptingAdmins{}, http.MethodPost,
				"/api/v1/admin/chua-co-route", "token-hop-le", map[string]string{"Sec-Fetch-Site": site})

			if response.Code != http.StatusForbidden {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusForbidden)
			}
		})
	}
}

// TestAdminWriteWithoutBodyFromSameOriginPasses: trình duyệt gửi Sec-Fetch-Site same-origin khi gọi từ chính trang admin.
func TestAdminWriteWithoutBodyFromSameOriginPasses(t *testing.T) {
	t.Parallel()

	response := serveAdminWithHeaders(t, acceptingAdmins{}, http.MethodPost,
		"/api/v1/admin/chua-co-route", "token-hop-le", map[string]string{"Sec-Fetch-Site": "same-origin"})

	if response.Code == http.StatusForbidden || response.Code == http.StatusUnsupportedMediaType {
		t.Fatalf("status = %d, want the same-origin request to pass the checks", response.Code)
	}
}

// TestAdminWriteWithBodyStillRequiresJSONContentType: body có nội dung mà thiếu Content-Type vẫn bị từ chối.
func TestAdminWriteWithBodyStillRequiresJSONContentType(t *testing.T) {
	t.Parallel()

	stub := &adminStub{}
	body := `{"email":"admin@example.com","password":"mat-khau"}`

	response := serveAdmin(t, rejectingAdmins{}, stub,
		http.MethodPost, "/api/v1/admin/session", "", "", body)

	if response.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusUnsupportedMediaType)
	}

	if stub.loginCalls != 0 {
		t.Fatalf("login handler calls = %d, want 0 when content type is missing", stub.loginCalls)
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

// CreateAdminRoomImage chỉ cần cho biết yêu cầu đã qua được middleware.
func (s *adminStub) CreateAdminRoomImage(
	context.Context, api.CreateAdminRoomImageRequestObject,
) (api.CreateAdminRoomImageResponseObject, error) {
	return api.CreateAdminRoomImage201JSONResponse{}, nil
}

// TestAdminMultipartIsOnlyAcceptedForImageUpload: chỉ tải ảnh nhận multipart, các yêu cầu ghi khác vẫn cần JSON.
func TestAdminMultipartIsOnlyAcceptedForImageUpload(t *testing.T) {
	t.Parallel()

	const contentType = "multipart/form-data; boundary=x"
	const body = "--x\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\n\r\nx\r\n--x--\r\n"

	cases := []struct {
		name, method, target, contentType string
		want                              int
	}{
		{"upload multipart", http.MethodPost, "/api/v1/admin/rooms/p101/images", contentType, http.StatusCreated},
		{"upload json", http.MethodPost, "/api/v1/admin/rooms/p101/images", "application/json", http.StatusUnsupportedMediaType},
		{"order multipart", http.MethodPut, "/api/v1/admin/rooms/p101/images/order", contentType, http.StatusUnsupportedMediaType},
		{"login multipart", http.MethodPost, "/api/v1/admin/session", contentType, http.StatusUnsupportedMediaType},
	}

	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()

			response := serveAdmin(t, acceptingAdmins{}, &adminStub{},
				testCase.method, testCase.target, testCase.contentType, "token-hop-le", body)

			if response.Code != testCase.want {
				t.Fatalf("status = %d, want %d (body: %s)", response.Code, testCase.want, response.Body.String())
			}
		})
	}
}

// TestAdminImageUploadFromOtherSiteIsRejected: route tải ảnh nhận multipart nên Sec-Fetch-Site là lớp chặn chính.
func TestAdminImageUploadFromOtherSiteIsRejected(t *testing.T) {
	t.Parallel()

	response := serveAdminWithHeaders(t, acceptingAdmins{},
		http.MethodPost, "/api/v1/admin/rooms/p101/images", "token-hop-le",
		map[string]string{"Sec-Fetch-Site": "cross-site", "Content-Type": "multipart/form-data; boundary=x"})

	if response.Code != http.StatusForbidden {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusForbidden)
	}
}
