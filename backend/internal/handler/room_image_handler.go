package handler

import (
	"context"
	"encoding/base64"
	"fmt"
	"log/slog"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// maxRoomImageBase64Chars là độ dài tối đa của chuỗi base64 cho ảnh 5 MB, khớp với hợp đồng API.
const maxRoomImageBase64Chars = 6990508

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

// CreateAdminRoomImage nhận ảnh base64 trong JSON rồi lưu vào kho.
func (h *RoomImageHandler) CreateAdminRoomImage(
	ctx context.Context, request api.CreateAdminRoomImageRequestObject,
) (api.CreateAdminRoomImageResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}
	if len(request.Body.ContentBase64) > maxRoomImageBase64Chars {
		return nil, fmt.Errorf("ảnh quá 5 MB: %w", models.ErrInvalidInput)
	}

	data, err := base64.StdEncoding.DecodeString(request.Body.ContentBase64)
	if err != nil {
		return nil, fmt.Errorf("ảnh không phải base64: %w", models.ErrInvalidInput)
	}

	alt := ""
	if request.Body.Alt != nil {
		alt = *request.Body.Alt
	}

	image, err := h.service.UploadAdminRoomImage(ctx, request.Slug, data, alt)
	if err != nil {
		return nil, err
	}

	return api.CreateAdminRoomImage201JSONResponse(toAdminRoomImage(image)), nil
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
