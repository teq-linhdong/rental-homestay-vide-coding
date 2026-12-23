// Package clock cung cấp đồng hồ để nghiệp vụ không gọi time.Now() trực tiếp, nhờ đó test được theo thời gian.
package clock

import (
	"sync"
	"time"
)

// Clock trả về thời điểm hiện tại theo UTC.
type Clock interface {
	Now() time.Time
}

// System là đồng hồ thật của hệ thống.
type System struct{}

// Now trả về thời điểm hiện tại theo UTC.
func (System) Now() time.Time {
	return time.Now().UTC()
}

// Fixed là đồng hồ đứng yên, dùng trong test. Có thể đổi thời điểm bằng Set và Advance.
type Fixed struct {
	mu  sync.Mutex
	now time.Time
}

// NewFixed tạo Fixed đứng ở thời điểm t.
func NewFixed(t time.Time) *Fixed {
	return &Fixed{now: t.UTC()}
}

// Now trả về thời điểm đang đứng.
func (f *Fixed) Now() time.Time {
	f.mu.Lock()
	defer f.mu.Unlock()

	return f.now
}

// Set đặt lại thời điểm.
func (f *Fixed) Set(t time.Time) {
	f.mu.Lock()
	defer f.mu.Unlock()

	f.now = t.UTC()
}

// Advance cộng thêm một khoảng thời gian.
func (f *Fixed) Advance(d time.Duration) {
	f.mu.Lock()
	defer f.mu.Unlock()

	f.now = f.now.Add(d)
}
