package app

import (
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/handler"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

func newBookingModule(pool *pgxpool.Pool, logger *slog.Logger, ipHashSecret, imageBaseURL string) *handler.BookingHandler {
	bookingRepository := repository.NewBookingRepository(pool)
	roomRepository := repository.NewRoomRepository(pool, imageBaseURL)
	bookingService := service.NewBookingService(bookingRepository, roomRepository, clock.System{}, ipHashSecret)

	return handler.NewBookingHandler(bookingService, logger)
}
