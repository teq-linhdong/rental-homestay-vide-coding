package handler

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"mime/multipart"
	"unicode/utf8"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

const (
	// maxRoomImageFileBytes là dung lượng tối đa của file ảnh, khớp với hợp đồng API.
	maxRoomImageFileBytes = 5 << 20
	// maxRoomImageAltBytes đủ cho 200 ký tự UTF-8 (tối đa 4 byte mỗi ký tự).
	maxRoomImageAltBytes = 800
)

// RoomImageHandler xử lý ảnh của phòng trong màn quản trị.
type RoomImageHandler struct {
	service service.RoomImageService
	logger  *slog.Logger
}

// NewRoomImageHandler tạo RoomImageHandler.
func NewRoomImageHandler(imageService service.RoomImageService, logger *slog.Logger) *RoomImageHandler {
	return &RoomImageHandler{service: imageService, logger: logger}
}

// ListAdminRoomImages trả ảnh của phòng theo thứ tự hiển thị.
func (h *RoomImageHandler) ListAdminRoomImages(
	ctx context.Context, request api.ListAdminRoomImagesRequestObject,
) (api.ListAdminRoomImagesResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	images, err := h.service.ListAdminRoomImages(ctx, request.Slug)
	if err != nil {
		return nil, err
	}

	return api.ListAdminRoomImages200JSONResponse(toAdminRoomImageList(images)), nil
}

// CreateAdminRoomImage nhận ảnh multipart/form-data rồi lưu vào kho.
func (h *RoomImageHandler) CreateAdminRoomImage(
	ctx context.Context, request api.CreateAdminRoomImageRequestObject,
) (api.CreateAdminRoomImageResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	data, alt, err := readRoomImageForm(request.Body)
	if err != nil {
		return nil, err
	}

	image, err := h.service.UploadAdminRoomImage(ctx, request.Slug, data, alt)
	if err != nil {
		return nil, err
	}

	return api.CreateAdminRoomImage201JSONResponse(toAdminRoomImage(image)), nil
}

// readRoomImageForm đọc trường `file` và `alt`, mỗi trường nhiều nhất một lần. Trường lạ bị từ chối.
func readRoomImageForm(reader *multipart.Reader) ([]byte, string, error) {
	var data, alt []byte

	seen := map[string]bool{}

	for {
		part, err := reader.NextPart()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return nil, "", fmt.Errorf("đọc multipart (%w): %w", err, models.ErrInvalidInput)
		}

		name := part.FormName()
		if seen[name] {
			return nil, "", fmt.Errorf("trường %q bị lặp: %w", name, models.ErrInvalidInput)
		}
		seen[name] = true

		switch name {
		case "file":
			data, err = readLimited(part, maxRoomImageFileBytes)
		case "alt":
			alt, err = readLimited(part, maxRoomImageAltBytes)
		default:
			err = fmt.Errorf("trường không được hỗ trợ: %w", models.ErrInvalidInput)
		}
		if err != nil {
			return nil, "", err
		}
	}

	if !seen["file"] {
		return nil, "", fmt.Errorf("thiếu file ảnh: %w", models.ErrInvalidInput)
	}

	// Database chỉ nhận UTF-8; chặn ở đây để trả 400 thay vì lỗi ghi sau khi đã tải file lên kho.
	if !utf8.Valid(alt) {
		return nil, "", fmt.Errorf("mô tả ảnh không phải UTF-8: %w", models.ErrInvalidInput)
	}

	return data, string(alt), nil
}

// readLimited đọc hết reader, báo lỗi nếu dài hơn limit byte.
func readLimited(reader io.Reader, limit int64) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(reader, limit+1))
	if err != nil {
		return nil, fmt.Errorf("đọc multipart (%w): %w", err, models.ErrInvalidInput)
	}
	if int64(len(data)) > limit {
		return nil, fmt.Errorf("nội dung quá %d byte: %w", limit, models.ErrInvalidInput)
	}

	return data, nil
}

// ReplaceAdminRoomImageOrder đặt lại thứ tự ảnh của phòng.
func (h *RoomImageHandler) ReplaceAdminRoomImageOrder(
	ctx context.Context, request api.ReplaceAdminRoomImageOrderRequestObject,
) (api.ReplaceAdminRoomImageOrderResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	images, err := h.service.ReorderAdminRoomImages(ctx, request.Slug, request.Body.ImageIds)
	if err != nil {
		return nil, err
	}

	return api.ReplaceAdminRoomImageOrder200JSONResponse(toAdminRoomImageList(images)), nil
}

// DeleteAdminRoomImage xóa một ảnh của phòng.
func (h *RoomImageHandler) DeleteAdminRoomImage(
	ctx context.Context, request api.DeleteAdminRoomImageRequestObject,
) (api.DeleteAdminRoomImageResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	if err := h.service.DeleteAdminRoomImage(ctx, request.Slug, request.Id); err != nil {
		return nil, err
	}

	return api.DeleteAdminRoomImage204Response{}, nil
}

func toAdminRoomImageList(images []models.RoomImage) api.AdminRoomImageList {
	items := make([]api.AdminRoomImage, 0, len(images))
	for _, image := range images {
		items = append(items, toAdminRoomImage(image))
	}

	return api.AdminRoomImageList{Items: items}
}

func toAdminRoomImage(image models.RoomImage) api.AdminRoomImage {
	return api.AdminRoomImage{
		Id:        image.ID,
		Url:       image.URL,
		Alt:       image.Alt,
		SortOrder: image.SortOrder,
	}
}
