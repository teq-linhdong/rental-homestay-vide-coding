// Package mailer gửi email qua HTTP API của Resend. Dùng net/http, không cần SDK, nên không thêm thư viện.
package mailer

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// Message là một email chữ thuần.
type Message struct {
	To      string
	Subject string
	Text    string
}

// Mailer gửi một email. Lỗi không được chứa địa chỉ người nhận hay nội dung thư.
type Mailer interface {
	Send(ctx context.Context, message Message) error
}

const resendEndpoint = "https://api.resend.com/emails"

// Resend là Mailer trên API của Resend.
type Resend struct {
	apiKey   string
	from     string
	endpoint string
	client   *http.Client
}

// NewResend tạo Mailer. from là địa chỉ người gửi đã xác minh trên Resend.
func NewResend(apiKey, from string) *Resend {
	return &Resend{
		apiKey:   apiKey,
		from:     from,
		endpoint: resendEndpoint,
		client:   &http.Client{Timeout: 15 * time.Second},
	}
}

// Send gửi một email. Mã trạng thái ngoài 2xx được báo lại, còn nội dung phản hồi không đưa vào lỗi.
func (r *Resend) Send(ctx context.Context, message Message) error {
	payload, err := json.Marshal(map[string]any{
		"from":    r.from,
		"to":      []string{message.To},
		"subject": message.Subject,
		"text":    message.Text,
	})
	if err != nil {
		return fmt.Errorf("marshal email: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, r.endpoint, bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("new email request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+r.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := r.client.Do(req)
	if err != nil {
		return fmt.Errorf("send email: %w", err)
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 1<<16))

	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		return fmt.Errorf("send email: resend trả HTTP %d", resp.StatusCode)
	}

	return nil
}
