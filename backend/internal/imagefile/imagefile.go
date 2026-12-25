// Package imagefile xác định loại file ảnh từ nội dung. Chỉ JPG, PNG và WebP được nhận.
package imagefile

import "net/http"

// Detect trả kiểu MIME và đuôi file nếu nội dung là JPG, PNG hoặc WebP. Tên file và header do khách gửi không được dùng.
func Detect(data []byte) (contentType, extension string, ok bool) {
	switch contentType = http.DetectContentType(data); contentType {
	case "image/jpeg":
		return contentType, "jpg", true
	case "image/png":
		return contentType, "png", true
	case "image/webp":
		return contentType, "webp", true
	default:
		return "", "", false
	}
}
