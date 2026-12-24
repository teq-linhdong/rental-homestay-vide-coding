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

// ErrUnauthorized báo rằng chưa đăng nhập, phiên hết hạn, hoặc email và mật khẩu không khớp.
var ErrUnauthorized = errors.New("unauthorized")

// ErrInvalidInput báo rằng tham số của khách không hợp lệ, như sắp xếp hoặc khoảng giá không có trong danh sách.
var ErrInvalidInput = errors.New("invalid input")

// ErrInvalidTransition báo rằng đơn không ở trạng thái cho phép thao tác, như xác nhận đơn đã hủy.
var ErrInvalidTransition = errors.New("invalid status transition")
