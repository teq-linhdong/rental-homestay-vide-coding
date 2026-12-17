package service_test

import (
	"context"
	"errors"
	"testing"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

type pingFunc func(ctx context.Context) error

func (f pingFunc) Ping(ctx context.Context) error { return f(ctx) }

func TestCheckReadiness(t *testing.T) {
	t.Parallel()

	errRefused := errors.New("connection refused")

	tests := map[string]struct {
		pingErr error
		want    error
	}{
		"database trả lời":            {pingErr: nil, want: nil},
		"database không trả lời được": {pingErr: errRefused, want: models.ErrDatabaseUnavailable},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			healthService := service.NewHealthService(pingFunc(func(context.Context) error { return test.pingErr }))

			if err := healthService.CheckReadiness(t.Context()); !errors.Is(err, test.want) {
				t.Errorf("CheckReadiness() error = %v, want %v", err, test.want)
			}
		})
	}
}

func TestCheckReadinessLimitsWaitingTime(t *testing.T) {
	t.Parallel()

	healthService := service.NewHealthService(pingFunc(func(ctx context.Context) error {
		if _, ok := ctx.Deadline(); !ok {
			t.Error("ping has no deadline")
		}

		return nil
	}))

	if err := healthService.CheckReadiness(t.Context()); err != nil {
		t.Errorf("CheckReadiness() error = %v", err)
	}
}
