package handler

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/adminauth"
	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// AdminHandler đổi request đăng nhập và phiên admin thành lời gọi service, và đổi kết quả sang response.
type AdminHandler struct {
	service service.AdminService
	logger  *slog.Logger
}

// NewAdminHandler tạo AdminHandler.
func NewAdminHandler(adminService service.AdminService, logger *slog.Logger) *AdminHandler {
	return &AdminHandler{service: adminService, logger: logger}
}

// CreateAdminSession đăng nhập và đặt cookie phiên. Sai thông tin trả 401, bị khóa tạm trả 429.
func (h *AdminHandler) CreateAdminSession(
	ctx context.Context, request api.CreateAdminSessionRequestObject,
) (api.CreateAdminSessionResponseObject, error) {
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	token, err := h.service.Login(ctx, string(request.Body.Email), request.Body.Password)
	if err != nil {
		return nil, err
	}

	cookie := sessionCookie(token, int(service.AdminSessionLifetime.Seconds()))

	return api.CreateAdminSession204Response{
		Headers: api.AdminSessionSetResponseHeaders{SetCookie: &cookie},
	}, nil
}

// DeleteAdminSession hủy phiên hiện tại và xóa cookie ở trình duyệt.
func (h *AdminHandler) DeleteAdminSession(
	ctx context.Context, _ api.DeleteAdminSessionRequestObject,
) (api.DeleteAdminSessionResponseObject, error) {
	session, ok := adminauth.FromContext(ctx)
	if !ok {
		return nil, models.ErrUnauthorized
	}

	if err := h.service.Logout(ctx, session.Token); err != nil {
		return nil, err
	}

	cookie := sessionCookie("", -1)

	return api.DeleteAdminSession204Response{
		Headers: api.AdminSessionClearedResponseHeaders{SetCookie: &cookie},
	}, nil
}

// GetAdminMe trả tài khoản đang đăng nhập.
func (h *AdminHandler) GetAdminMe(
	ctx context.Context, _ api.GetAdminMeRequestObject,
) (api.GetAdminMeResponseObject, error) {
	session, ok := adminauth.FromContext(ctx)
	if !ok {
		return nil, models.ErrUnauthorized
	}

	return api.GetAdminMe200JSONResponse{Email: openapi_types.Email(session.Admin.Email)}, nil
}

// sessionCookie tạo header Set-Cookie. maxAge âm (-1) cho Max-Age=0, tức là xóa cookie.
func sessionCookie(value string, maxAge int) string {
	cookie := http.Cookie{
		Name:     adminauth.CookieName,
		Value:    value,
		Path:     "/",
		MaxAge:   maxAge,
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteStrictMode,
	}

	return cookie.String()
}
