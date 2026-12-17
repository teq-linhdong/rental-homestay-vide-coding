// Package models chứa kiểu dữ liệu và lỗi nghiệp vụ dùng chung giữa các lớp.
package models

import "errors"

// ErrDatabaseUnavailable báo rằng database không phản hồi.
var ErrDatabaseUnavailable = errors.New("database unavailable")
