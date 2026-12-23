package problem_test

import (
	"fmt"
	"net/http"
	"testing"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/problem"
)

func TestStatusForRateLimitedIsTooManyRequests(t *testing.T) {
	t.Parallel()

	status, _, ok := problem.StatusFor(fmt.Errorf("gửi quá nhiều: %w", models.ErrRateLimited))
	if !ok || status != http.StatusTooManyRequests {
		t.Errorf("StatusFor(ErrRateLimited) = %d, %t; want 429, true", status, ok)
	}
}
