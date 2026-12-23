// Package models chứa kiểu dữ liệu và lỗi nghiệp vụ dùng chung giữa các lớp.
package models

import "errors"

// ErrDatabaseUnavailable báo rằng database không phản hồi.
var ErrDatabaseUnavailable = errors.New("database unavailable")

// ErrNotFound báo rằng đối tượng không tồn tại hoặc không được phép thấy (ví dụ phòng đang ẩn).
var ErrNotFound = errors.New("not found")

// ErrConflict báo rằng thao tác trái với dữ liệu hiện có, như đặt trùng lịch.
var ErrConflict = errors.New("conflict")

// ErrRateLimited báo rằng khách gửi quá nhiều yêu cầu trong khoảng thời gian cho phép.
var ErrRateLimited = errors.New("rate limited")

// ErrInvalidInput báo rằng tham số của khách không hợp lệ, như sắp xếp hoặc khoảng giá không có trong danh sách.
var ErrInvalidInput = errors.New("invalid input")
