package config_test

import (
	"log/slog"
	"strings"
	"testing"

	"happy-home/backend/internal/config"
)

func env(values map[string]string) func(string) string {
	return func(key string) string { return values[key] }
}

func TestLoadUsesDefaults(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(map[string]string{
		"DATABASE_URL": "postgres://db", "IP_HASH_SECRET": "secret",
		"STORAGE_ENDPOINT": "http://minio:9000", "STORAGE_BUCKET": "ten-bucket",
		"STORAGE_ACCESS_KEY_ID": "id", "STORAGE_SECRET_ACCESS_KEY": "key",
		"STORAGE_PUBLIC_BASE_URL": "http://localhost:9000/ten-bucket",
		"MAIL_API_KEY":            "re_test", "MAIL_FROM": "Happy Home <dat-phong@example.com>",
	}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}

	want := config.Config{
		HTTPAddr: ":8080", DatabaseURL: "postgres://db", IPHashSecret: "secret", LogLevel: slog.LevelInfo,
		Storage: config.StorageConfig{
			Endpoint: "http://minio:9000", Region: "auto", Bucket: "ten-bucket",
			AccessKeyID: "id", SecretAccessKey: "key", PublicBaseURL: "http://localhost:9000/ten-bucket",
		},
		Mail: config.MailConfig{APIKey: "re_test", From: "Happy Home <dat-phong@example.com>"},
	}
	if cfg != want {
		t.Errorf("Load() = %+v, want %+v", cfg, want)
	}
}

func TestLoadReportsEveryProblem(t *testing.T) {
	t.Parallel()

	_, err := config.Load(env(map[string]string{"LOG_LEVEL": "loud"}))
	if err == nil {
		t.Fatal("Load() error = nil, want error")
	}

	for _, want := range []string{"DATABASE_URL", "IP_HASH_SECRET", "LOG_LEVEL", "STORAGE_ENDPOINT", "STORAGE_PUBLIC_BASE_URL", "MAIL_API_KEY", "MAIL_FROM"} {
		if !strings.Contains(err.Error(), want) {
			t.Errorf("error %q does not mention %s", err, want)
		}
	}
}
