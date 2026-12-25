// Package config đọc cấu hình từ biến môi trường.
package config

import (
	"errors"
	"fmt"
	"log/slog"
)

// Config là toàn bộ cấu hình của API.
type Config struct {
	HTTPAddr    string
	DatabaseURL string
	// IPHashSecret là khóa để băm IP của khách khi đếm số lần gửi đơn. Không có khóa thì IPv4 đảo ngược được.
	IPHashSecret string
	LogLevel     slog.Level
	Storage      StorageConfig
	Mail         MailConfig
}

// MailConfig là thông tin gửi email qua Resend.
type MailConfig struct {
	APIKey string
	// From là địa chỉ người gửi đã xác minh trên Resend, ví dụ "Happy Home <dat-phong@domain.vn>".
	From string
}

// StorageConfig là kho lưu ảnh tương thích S3: Cloudflare R2 khi chạy thật, MinIO khi chạy dev.
type StorageConfig struct {
	Endpoint        string
	Region          string
	Bucket          string
	AccessKeyID     string
	SecretAccessKey string
	// PublicBaseURL là địa chỉ mà trình duyệt đọc ảnh, ví dụ https://anh.example.com hoặc http://localhost:9000/ten-bucket.
	PublicBaseURL string
}

// Load đọc cấu hình qua getenv, báo mọi lỗi cùng lúc.
func Load(getenv func(string) string) (Config, error) {
	var errs []error

	cfg := Config{
		HTTPAddr:    withDefault(getenv("HTTP_ADDR"), ":8080"),
		DatabaseURL: getenv("DATABASE_URL"),
	}

	if cfg.DatabaseURL == "" {
		errs = append(errs, errors.New("DATABASE_URL is required"))
	}

	cfg.IPHashSecret = getenv("IP_HASH_SECRET")
	if cfg.IPHashSecret == "" {
		errs = append(errs, errors.New("IP_HASH_SECRET is required"))
	}

	cfg.Storage = StorageConfig{
		Endpoint:        getenv("STORAGE_ENDPOINT"),
		Region:          withDefault(getenv("STORAGE_REGION"), "auto"),
		Bucket:          getenv("STORAGE_BUCKET"),
		AccessKeyID:     getenv("STORAGE_ACCESS_KEY_ID"),
		SecretAccessKey: getenv("STORAGE_SECRET_ACCESS_KEY"),
		PublicBaseURL:   getenv("STORAGE_PUBLIC_BASE_URL"),
	}
	cfg.Mail = MailConfig{APIKey: getenv("MAIL_API_KEY"), From: getenv("MAIL_FROM")}

	for name, value := range map[string]string{
		"MAIL_API_KEY":              cfg.Mail.APIKey,
		"MAIL_FROM":                 cfg.Mail.From,
		"STORAGE_ENDPOINT":          cfg.Storage.Endpoint,
		"STORAGE_BUCKET":            cfg.Storage.Bucket,
		"STORAGE_ACCESS_KEY_ID":     cfg.Storage.AccessKeyID,
		"STORAGE_SECRET_ACCESS_KEY": cfg.Storage.SecretAccessKey,
		"STORAGE_PUBLIC_BASE_URL":   cfg.Storage.PublicBaseURL,
	} {
		if value == "" {
			errs = append(errs, fmt.Errorf("%s is required", name))
		}
	}

	if err := cfg.LogLevel.UnmarshalText([]byte(withDefault(getenv("LOG_LEVEL"), "info"))); err != nil {
		errs = append(errs, fmt.Errorf("LOG_LEVEL: %w", err))
	}

	if err := errors.Join(errs...); err != nil {
		return Config{}, fmt.Errorf("load config: %w", err)
	}

	return cfg, nil
}

func withDefault(value, fallback string) string {
	if value == "" {
		return fallback
	}

	return value
}
