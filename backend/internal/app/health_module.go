package app

import (
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

func newHealthModule(pool *pgxpool.Pool, logger *slog.Logger) *handler.HealthHandler {
	healthRepository := repository.NewHealthRepository(pool)
	healthService := service.NewHealthService(healthRepository)

	return handler.NewHealthHandler(healthService, logger)
}
