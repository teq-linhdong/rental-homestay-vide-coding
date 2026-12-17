package service

import (
	"context"
	"fmt"
	"time"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// Giới hạn ngắn để health check trả lời nhanh khi database treo.
const pingTimeout = 2 * time.Second

type healthService struct {
	repository repository.HealthRepository
}

// NewHealthService tạo HealthService.
func NewHealthService(healthRepository repository.HealthRepository) HealthService {
	return &healthService{repository: healthRepository}
}

func (s *healthService) CheckReadiness(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, pingTimeout)
	defer cancel()

	if err := s.repository.Ping(ctx); err != nil {
		return fmt.Errorf("%w: %w", models.ErrDatabaseUnavailable, err)
	}

	return nil
}
