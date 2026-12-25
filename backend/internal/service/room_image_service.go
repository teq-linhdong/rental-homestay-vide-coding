package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"unicode/utf8"

	"happy-home/backend/internal/imagefile"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/storage"
)

// maxRoomImageBytes là dung lượng tối đa của một ảnh, khớp với hợp đồng API.
const maxRoomImageBytes = 5 << 20

// maxRoomImageAltRunes là độ dài tối đa của mô tả ảnh, khớp với hợp đồng API.
const maxRoomImageAltRunes = 200

type roomImageService struct {
	repository repository.RoomImageRepository
	storage    storage.ObjectStorage
}

// NewRoomImageService tạo RoomImageService. File được ghi vào kho trước, dòng database ghi sau;
// nếu ghi dòng lỗi thì xóa file vừa ghi, để không để lại file mồ côi.
func NewRoomImageService(imageRepository repository.RoomImageRepository, objects storage.ObjectStorage) RoomImageService {
	return &roomImageService{repository: imageRepository, storage: objects}
}

func (s *roomImageService) ListAdminRoomImages(ctx context.Context, slug string) ([]models.RoomImage, error) {
	roomID, err := s.repository.FindRoomID(ctx, slug)
	if err != nil {
		return nil, fmt.Errorf("list admin room images: %w", err)
	}

	images, err := s.repository.ListRoomImages(ctx, roomID)
	if err != nil {
		return nil, fmt.Errorf("list admin room images: %w", err)
	}

	return images, nil
}

func (s *roomImageService) UploadAdminRoomImage(ctx context.Context, slug string, data []byte, alt string) (models.RoomImage, error) {
	alt = strings.TrimSpace(alt)
	if utf8.RuneCountInString(alt) > maxRoomImageAltRunes {
		return models.RoomImage{}, fmt.Errorf("mô tả ảnh quá %d ký tự: %w", maxRoomImageAltRunes, models.ErrInvalidInput)
	}

	if len(data) == 0 || len(data) > maxRoomImageBytes {
		return models.RoomImage{}, fmt.Errorf("ảnh phải từ 1 byte đến 5 MB: %w", models.ErrInvalidInput)
	}

	// Kiểu ảnh lấy từ nội dung, không theo tên hay Content-Type do khách gửi.
	contentType, extension, ok := imagefile.Detect(data)
	if !ok {
		return models.RoomImage{}, fmt.Errorf("ảnh phải là JPG, PNG hoặc WebP: %w", models.ErrInvalidInput)
	}

	roomID, err := s.repository.FindRoomID(ctx, slug)
	if err != nil {
		return models.RoomImage{}, fmt.Errorf("upload room image: %w", err)
	}

	key, err := newRoomImageKey(slug, extension)
	if err != nil {
		return models.RoomImage{}, err
	}

	if err := s.storage.Put(ctx, key, contentType, data); err != nil {
		return models.RoomImage{}, fmt.Errorf("upload room image: %w", err)
	}

	image, err := s.repository.AppendRoomImage(ctx, roomID, key, alt)
	if err != nil {
		// Xóa file vừa ghi; nếu xóa cũng lỗi thì file mồ côi chỉ tốn chỗ, không ảnh hưởng trang.
		_ = s.storage.Delete(ctx, key)

		return models.RoomImage{}, fmt.Errorf("upload room image: %w", err)
	}

	return image, nil
}

func (s *roomImageService) DeleteAdminRoomImage(ctx context.Context, slug string, imageID int64) error {
	roomID, err := s.repository.FindRoomID(ctx, slug)
	if err != nil {
		return fmt.Errorf("delete room image: %w", err)
	}

	// Xóa file trước: nếu lỗi thì dòng còn nguyên và admin thử lại được. Xóa file hai lần vẫn không lỗi.
	key, err := s.repository.FindRoomImageKey(ctx, roomID, imageID)
	if err != nil {
		return fmt.Errorf("delete room image: %w", err)
	}

	if err := s.storage.Delete(ctx, key); err != nil {
		return fmt.Errorf("delete room image: %w", err)
	}

	if err := s.repository.DeleteRoomImage(ctx, roomID, imageID); err != nil {
		return fmt.Errorf("delete room image: %w", err)
	}

	return nil
}

func (s *roomImageService) ReorderAdminRoomImages(ctx context.Context, slug string, imageIDs []int64) ([]models.RoomImage, error) {
	roomID, err := s.repository.FindRoomID(ctx, slug)
	if err != nil {
		return nil, fmt.Errorf("reorder room images: %w", err)
	}

	err = s.repository.Transact(ctx, func(txCtx context.Context) error {
		current, err := s.repository.ListRoomImages(txCtx, roomID)
		if err != nil {
			return fmt.Errorf("list room images: %w", err)
		}

		if err := checkCompleteOrder(current, imageIDs); err != nil {
			return err
		}

		for position, imageID := range imageIDs {
			if err := s.repository.UpdateRoomImageSortOrder(txCtx, roomID, imageID, position); err != nil {
				return fmt.Errorf("set room image order: %w", err)
			}
		}

		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("reorder room images: %w", err)
	}

	return s.ListAdminRoomImages(ctx, slug)
}

// checkCompleteOrder kiểm tra danh sách mới đúng bằng tập ảnh hiện có: đủ, không trùng, không lạ.
func checkCompleteOrder(current []models.RoomImage, imageIDs []int64) error {
	if len(imageIDs) != len(current) {
		return fmt.Errorf("thứ tự phải gồm đúng %d ảnh của phòng: %w", len(current), models.ErrInvalidInput)
	}

	known := make(map[int64]bool, len(current))
	for _, image := range current {
		known[image.ID] = true
	}

	seen := make(map[int64]bool, len(imageIDs))
	for _, imageID := range imageIDs {
		if !known[imageID] || seen[imageID] {
			return fmt.Errorf("mã ảnh %d không hợp lệ hoặc bị lặp: %w", imageID, models.ErrInvalidInput)
		}
		seen[imageID] = true
	}

	return nil
}

// newRoomImageKey tạo khóa ngẫu nhiên trong thư mục của phòng, không lộ tên file gốc.
func newRoomImageKey(slug, extension string) (string, error) {
	random := make([]byte, 16)
	if _, err := rand.Read(random); err != nil {
		return "", fmt.Errorf("new room image key: %w", err)
	}

	return fmt.Sprintf("rooms/%s/%s.%s", slug, hex.EncodeToString(random), extension), nil
}
