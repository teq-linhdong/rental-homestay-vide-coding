package repository

import (
	"context"
	"fmt"

	"happy-home/backend/internal/repository/db"
)

type healthRepository struct {
	queries *db.Queries
}

// NewHealthRepository tạo HealthRepository từ một kết nối hoặc pool.
func NewHealthRepository(conn db.DBTX) HealthRepository {
	return &healthRepository{queries: db.New(conn)}
}

// Ping chạy một truy vấn nhỏ để chắc rằng database trả lời được.
func (r *healthRepository) Ping(ctx context.Context) error {
	if _, err := r.queries.Ping(ctx); err != nil {
		return fmt.Errorf("ping database: %w", err)
	}

	return nil
}
