package repository_test

import (
	"testing"

	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"

	"happy-home/backend/internal/database"
	"happy-home/backend/internal/repository"
	"happy-home/backend/migrations"
)

func TestRepositoryAgainstPostgres(t *testing.T) {
	t.Parallel()

	ctx := t.Context()

	container, err := postgres.Run(ctx, "postgres:18-alpine", postgres.BasicWaitStrategies())
	testcontainers.CleanupContainer(t, container)

	if err != nil {
		t.Fatalf("start postgres: %v", err)
	}

	url, err := container.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		t.Fatalf("connection string: %v", err)
	}

	pool, err := database.Open(ctx, url)
	if err != nil {
		t.Fatalf("open database: %v", err)
	}
	defer pool.Close()

	if applied, err := database.Migrate(ctx, pool, migrations.FS); err != nil || applied == 0 {
		t.Fatalf("first Migrate() = %d, %v, want at least one migration", applied, err)
	}

	if applied, err := database.Migrate(ctx, pool, migrations.FS); err != nil || applied != 0 {
		t.Fatalf("second Migrate() = %d, %v, want 0, nil", applied, err)
	}

	healthRepository := repository.NewHealthRepository(pool)
	if err := healthRepository.Ping(ctx); err != nil {
		t.Errorf("Ping() error = %v", err)
	}

	pool.Close()

	if err := healthRepository.Ping(ctx); err == nil {
		t.Error("Ping() on closed pool error = nil, want error")
	}
}
