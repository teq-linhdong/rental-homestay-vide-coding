// Package clientip mang địa chỉ IP của khách trong context, để service chống gửi spam theo IP.
package clientip

import "context"

type contextKey struct{}

// NewContext gắn địa chỉ IP của khách vào ctx.
func NewContext(ctx context.Context, ip string) context.Context {
	return context.WithValue(ctx, contextKey{}, ip)
}

// FromContext trả về IP của khách, hoặc chuỗi rỗng nếu không có.
func FromContext(ctx context.Context) string {
	ip, _ := ctx.Value(contextKey{}).(string)

	return ip
}
