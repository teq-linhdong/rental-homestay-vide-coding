package app

import (
	"fmt"
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

func newAdminModule(pool *pgxpool.Pool, logger *slog.Logger) (*handler.AdminHandler, service.AdminService, error) {
	adminRepository := repository.NewAdminRepository(pool)

	adminService, err := service.NewAdminService(adminRepository, clock.System{})
	if err != nil {
		return nil, nil, fmt.Errorf("new admin service: %w", err)
	}

	return handler.NewAdminHandler(adminService, logger), adminService, nil
}
