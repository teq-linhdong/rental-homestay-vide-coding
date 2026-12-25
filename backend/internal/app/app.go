// Package app khởi tạo ứng dụng: nối các module với nhau và quản lý vòng đời server.
package app

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/config"
	"happy-home/backend/internal/database"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/mailer"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/routes"
	"happy-home/backend/internal/service"
	"happy-home/backend/internal/storage"
	"happy-home/backend/internal/worker"
)

// App là ứng dụng đã nối đủ phụ thuộc.
type App struct {
	addr          string
	router        http.Handler
	pool          *pgxpool.Pool
	logger        *slog.Logger
	notifications service.NotificationService
}

// notificationInterval là chu kỳ worker quét hàng đợi email.
const notificationInterval = 10 * time.Second

// New khởi tạo mọi module. Bên gọi phải gọi Close khi xong.
func New(ctx context.Context, cfg config.Config, logger *slog.Logger) (*App, error) {
	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return nil, err
	}

	adminHandler, admins, err := newAdminModule(pool, logger)
	if err != nil {
		pool.Close()

		return nil, err
	}

	objects := storage.NewS3(storage.S3Config{
		Endpoint:        cfg.Storage.Endpoint,
		Region:          cfg.Storage.Region,
		Bucket:          cfg.Storage.Bucket,
		AccessKeyID:     cfg.Storage.AccessKeyID,
		SecretAccessKey: cfg.Storage.SecretAccessKey,
	})

	notifications := service.NewNotificationService(
		repository.NewNotificationRepository(pool), mailer.NewResend(cfg.Mail.APIKey, cfg.Mail.From), clock.System{},
	)

	router, err := routes.New(handler.Handlers{
		HealthHandler:    newHealthModule(pool, logger),
		RoomHandler:      newRoomModule(pool, logger, cfg.Storage.PublicBaseURL),
		RoomImageHandler: newRoomImageModule(pool, logger, objects, cfg.Storage.PublicBaseURL),
		BookingHandler:   newBookingModule(pool, logger, cfg.IPHashSecret, cfg.Storage.PublicBaseURL),
		AdminHandler:     adminHandler,
	}, admins, logger)
	if err != nil {
		pool.Close()

		return nil, err
	}

	return &App{addr: cfg.HTTPAddr, router: router, pool: pool, logger: logger, notifications: notifications}, nil
}

// Run phục vụ đến khi ctx bị hủy. Worker gửi email chạy cùng và dừng khi ctx bị hủy.
func (a *App) Run(ctx context.Context) error {
	go worker.RunNotifications(ctx, a.notifications, a.logger, notificationInterval)

	return serve(ctx, a.addr, a.router, a.logger)
}

// Close giải phóng tài nguyên.
func (a *App) Close() {
	a.pool.Close()
}
