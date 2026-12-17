// Package service chứa logic nghiệp vụ. Lớp này không biết HTTP và không biết database.
package service

import "context"

// HealthService báo trạng thái hệ thống.
type HealthService interface {
	// CheckReadiness trả về models.ErrDatabaseUnavailable khi database không phản hồi.
	CheckReadiness(ctx context.Context) error
}
