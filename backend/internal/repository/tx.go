package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/repository/db"
)

// DBTX là kết nối dùng để chạy truy vấn, có thể là pool hoặc một transaction.
type DBTX = db.DBTX

// TxRunner chạy nhiều thao tác trong một transaction. Các repository được tạo từ conn trong fn
// sẽ cùng commit hoặc cùng rollback. Nếu fn trả lỗi thì mọi thay đổi bị hủy.
type TxRunner interface {
	RunInTx(ctx context.Context, fn func(ctx context.Context, conn DBTX) error) error
}

type pgxTxRunner struct {
	pool *pgxpool.Pool
}

// NewTxRunner tạo TxRunner từ pool.
func NewTxRunner(pool *pgxpool.Pool) TxRunner {
	return &pgxTxRunner{pool: pool}
}

// RunInTx bắt đầu transaction, chạy fn, rồi commit nếu fn không lỗi và rollback nếu có lỗi.
func (r *pgxTxRunner) RunInTx(ctx context.Context, fn func(ctx context.Context, conn DBTX) error) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin transaction: %w", err)
	}

	// Rollback dùng context không bị hủy, để vẫn chạy được khi chính ctx đã bị hủy.
	// Sau khi commit, Rollback trả ErrTxClosed, đó là trường hợp bình thường nên bỏ qua.
	defer func() { _ = tx.Rollback(context.WithoutCancel(ctx)) }()

	if err := fn(ctx, tx); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit transaction: %w", err)
	}

	return nil
}
