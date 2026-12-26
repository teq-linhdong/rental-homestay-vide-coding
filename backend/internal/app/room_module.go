package app

import (
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
	"happy-home/backend/internal/storage"
)

func newRoomModule(pool *pgxpool.Pool, logger *slog.Logger, imageBaseURL string) *handler.RoomHandler {
	roomRepository := repository.NewRoomRepository(pool, imageBaseURL)
	roomService := service.NewRoomService(roomRepository, clock.System{})

	return handler.NewRoomHandler(roomService, logger)
}

func newRoomImageModule(
	pool *pgxpool.Pool, logger *slog.Logger, store storage.ObjectStorage, imageBaseURL string,
) *handler.RoomImageHandler {
	imageService := service.NewRoomImageService(repository.NewRoomImageRepository(pool, imageBaseURL), store)

	return handler.NewRoomImageHandler(imageService, logger)
}
