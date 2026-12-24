// Package adminauth mang phiên đăng nhập của quản trị viên trong context, để handler biết ai đang gọi.
package adminauth

import (
	"context"

	"happy-home/backend/internal/models"
)

// Session là phiên đang dùng cho yêu cầu: admin đã xác thực và token trong cookie.
type Session struct {
	Admin models.Admin
	Token string
}

// CookieName là tên cookie giữ token phiên admin.
const CookieName = "hh_admin"

type contextKey struct{}

// NewContext gắn phiên đã xác thực vào ctx.
func NewContext(ctx context.Context, session Session) context.Context {
	return context.WithValue(ctx, contextKey{}, session)
}

// FromContext trả về phiên, hoặc false nếu yêu cầu chưa được xác thực.
func FromContext(ctx context.Context) (Session, bool) {
	session, ok := ctx.Value(contextKey{}).(Session)

	return session, ok
}
