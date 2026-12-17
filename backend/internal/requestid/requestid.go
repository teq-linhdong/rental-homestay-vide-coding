// Package requestid mang mã của từng request trong context, để nối log với lỗi trả về cho client.
package requestid

import (
	"context"
	"crypto/rand"
)

type contextKey struct{}

// NewContext gắn một mã mới vào ctx và trả về cả mã đó.
func NewContext(ctx context.Context) (context.Context, string) {
	id := rand.Text()

	return context.WithValue(ctx, contextKey{}, id), id
}

// FromContext trả về mã của request, hoặc chuỗi rỗng nếu không có.
func FromContext(ctx context.Context) string {
	id, _ := ctx.Value(contextKey{}).(string)

	return id
}
