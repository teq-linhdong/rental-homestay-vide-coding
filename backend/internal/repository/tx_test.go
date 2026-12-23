package repository_test

import (
	"context"
	"errors"
	"testing"

	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"

	"happy-home/backend/internal/database"
	"happy-home/backend/internal/repository"
)

// tableExists hỏi Postgres trực tiếp, không qua transaction đang thử nghiệm.
func tableExists(ctx context.Context, t *testing.T, pool repository.DBTX, name string) bool {
	t.Helper()

	var exists bool
	if err := pool.QueryRow(ctx, "SELECT to_regclass($1) IS NOT NULL", name).Scan(&exists); err != nil {
		t.Fatalf("check table %s: %v", name, err)
	}

	return exists
}

func TestRunInTxCommitsOrRollsBack(t *testing.T) {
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

	runner := repository.NewTxRunner(pool)

	t.Run("fn trả lỗi thì rollback mọi thay đổi", func(t *testing.T) {
		failure := errors.New("business failure")

		err := runner.RunInTx(ctx, func(ctx context.Context, conn repository.DBTX) error {
			if _, err := conn.Exec(ctx, "CREATE TABLE tx_rolled_back (id int)"); err != nil {
				t.Fatalf("create table in tx: %v", err)
			}

			return failure
		})
		if !errors.Is(err, failure) {
			t.Fatalf("RunInTx() error = %v, want %v", err, failure)
		}

		if tableExists(ctx, t, pool, "tx_rolled_back") {
			t.Error("table tồn tại sau khi fn trả lỗi, want rollback")
		}
	})

	t.Run("fn không lỗi thì commit", func(t *testing.T) {
		err := runner.RunInTx(ctx, func(ctx context.Context, conn repository.DBTX) error {
			_, err := conn.Exec(ctx, "CREATE TABLE tx_committed (id int)")

			return err
		})
		if err != nil {
			t.Fatalf("RunInTx() error = %v", err)
		}

		if !tableExists(ctx, t, pool, "tx_committed") {
			t.Error("table không tồn tại sau khi fn thành công, want commit")
		}
	})
}
