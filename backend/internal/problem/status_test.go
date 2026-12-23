package problem_test

import (
	"fmt"
	"net/http"
	"testing"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/problem"
)

func TestStatusFor(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		err    error
		status int
		ok     bool
	}{
		"không tìm thấy":          {fmt.Errorf("get room: %w", models.ErrNotFound), http.StatusNotFound, true},
		"trùng lịch":              {fmt.Errorf("insert: %w", models.ErrConflict), http.StatusConflict, true},
		"database không phản hồi": {models.ErrDatabaseUnavailable, http.StatusServiceUnavailable, true},
		"lỗi chưa biết":           {fmt.Errorf("secret detail"), 0, false},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			status, detail, ok := problem.StatusFor(test.err)
			if ok != test.ok || status != test.status {
				t.Fatalf("StatusFor() = (%d, %q, %t), want status %d, ok %t", status, detail, ok, test.status, test.ok)
			}

			if ok && detail == "" {
				t.Error("StatusFor() detail rỗng cho lỗi đã biết")
			}

			if !ok && detail != "" {
				t.Errorf("StatusFor() detail = %q cho lỗi chưa biết, want rỗng để không lộ chi tiết", detail)
			}
		})
	}
}
