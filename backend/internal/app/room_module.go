package app

import (
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

func newRoomModule(pool *pgxpool.Pool, logger *slog.Logger) *handler.RoomHandler {
	roomRepository := repository.NewRoomRepository(pool)
	roomService := service.NewRoomService(roomRepository, clock.System{})

	return handler.NewRoomHandler(roomService, logger)
}
