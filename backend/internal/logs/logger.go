// Package logs tạo logger dạng JSON, tự gắn request ID. Log ghi ra stdout để Docker và nền tảng deploy thu thập.
package logs

import (
	"context"
	"io"
	"log/slog"

	"happy-home/backend/internal/requestid"
)

// New tạo logger ghi ra w.
func New(w io.Writer, level slog.Level) *slog.Logger {
	return slog.New(requestIDHandler{slog.NewJSONHandler(w, &slog.HandlerOptions{Level: level})})
}

type requestIDHandler struct {
	slog.Handler
}

func (h requestIDHandler) Handle(ctx context.Context, record slog.Record) error {
	if id := requestid.FromContext(ctx); id != "" {
		record.AddAttrs(slog.String("request_id", id))
	}

	return h.Handler.Handle(ctx, record) //nolint:wrapcheck // chỉ bọc lại handler gốc
}

func (h requestIDHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return requestIDHandler{h.Handler.WithAttrs(attrs)}
}

func (h requestIDHandler) WithGroup(name string) slog.Handler {
	return requestIDHandler{h.Handler.WithGroup(name)}
}
