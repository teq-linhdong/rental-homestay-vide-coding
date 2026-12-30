package service_test

import (
	"bytes"
	"context"
	"errors"
	"slices"
	"strings"
	"testing"

	"github.com/google/uuid"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// fakeImages giữ ảnh trong bộ nhớ, đủ để kiểm tra luồng nghiệp vụ mà không cần database.
type fakeImages struct {
	images     []models.RoomImage
	nextID     int64
	appendErr  error
	deleteRows int
}

func (f *fakeImages) Transact(ctx context.Context, fn func(context.Context) error) error {
	return fn(ctx)
}

func (f *fakeImages) FindRoomID(_ context.Context, slug string) (uuid.UUID, error) {
	if slug != "phong-ban-cong" {
		return uuid.Nil, models.ErrNotFound
	}

	return testRoomID(), nil
}

func (f *fakeImages) ListRoomImages(context.Context, uuid.UUID) ([]models.RoomImage, error) {
	return slices.Clone(f.images), nil
}

func (f *fakeImages) AppendRoomImage(_ context.Context, _ uuid.UUID, key, alt string) (models.RoomImage, error) {
	if f.appendErr != nil {
		return models.RoomImage{}, f.appendErr
	}
	f.nextID++
	image := models.RoomImage{ID: f.nextID, Key: key, URL: "https://img.test/" + key, Alt: alt, SortOrder: len(f.images)}
	f.images = append(f.images, image)

	return image, nil
}

func (f *fakeImages) FindRoomImageKey(_ context.Context, _ uuid.UUID, imageID int64) (string, error) {
	for _, image := range f.images {
		if image.ID == imageID {
			return image.Key, nil
		}
	}

	return "", models.ErrNotFound
}

func (f *fakeImages) DeleteRoomImage(_ context.Context, _ uuid.UUID, imageID int64) error {
	f.deleteRows++
	f.images = slices.DeleteFunc(f.images, func(image models.RoomImage) bool { return image.ID == imageID })

	return nil
}

func (f *fakeImages) UpdateRoomImageSortOrder(_ context.Context, _ uuid.UUID, imageID int64, sortOrder int) error {
	for i := range f.images {
		if f.images[i].ID == imageID {
			f.images[i].SortOrder = sortOrder
		}
	}

	return nil
}

// fakeObjects ghi lại các file đã ghi và xóa, và có thể cố tình lỗi khi xóa.
type fakeObjects struct {
	stored    map[string][]byte
	deleted   []string
	deleteErr error
}

func (f *fakeObjects) Put(_ context.Context, key, _ string, body []byte) error {
	if f.stored == nil {
		f.stored = map[string][]byte{}
	}
	f.stored[key] = body

	return nil
}

func (f *fakeObjects) Delete(_ context.Context, key string) error {
	if f.deleteErr != nil {
		return f.deleteErr
	}
	f.deleted = append(f.deleted, key)

	return nil
}

// pngBytes là đầu file PNG hợp lệ để DetectContentType nhận ra.
func pngBytes(size int) []byte {
	data := []byte("\x89PNG\r\n\x1a\n")

	return append(data, bytes.Repeat([]byte{0}, size-len(data))...)
}

// Test này kiểm tra ảnh đúng loại được ghi vào kho dưới thư mục của phòng và thêm xuống cuối danh sách.
func TestUploadRoomImageStoresPNGUnderRoomFolder(t *testing.T) {
	images, objects := &fakeImages{}, &fakeObjects{}
	svc := service.NewRoomImageService(images, objects)

	image, err := svc.UploadAdminRoomImage(t.Context(), "phong-ban-cong", pngBytes(64), "  Giường đôi  ")
	if err != nil {
		t.Fatalf("UploadAdminRoomImage() error = %v", err)
	}

	if !strings.HasPrefix(image.Key, "rooms/phong-ban-cong/") || !strings.HasSuffix(image.Key, ".png") {
		t.Errorf("key = %q, muốn rooms/phong-ban-cong/<ngẫu nhiên>.png", image.Key)
	}
	if _, ok := objects.stored[image.Key]; !ok {
		t.Errorf("file %q không được ghi vào kho", image.Key)
	}
	if image.Alt != "Giường đôi" {
		t.Errorf("alt = %q, muốn đã cắt khoảng trắng", image.Alt)
	}
}

// Test này kiểm tra loại và dung lượng ảnh bị từ chối trước khi chạm kho hay database.
func TestUploadRoomImageRejectsBadFilesBeforeWriting(t *testing.T) {
	cases := map[string][]byte{
		"file rỗng":      {},
		"quá 5 MB":       pngBytes(5<<20 + 1),
		"văn bản":        []byte("hello, this is not an image"),
		"GIF không nhận": append([]byte("GIF89a"), make([]byte, 64)...),
	}

	for name, data := range cases {
		t.Run(name, func(t *testing.T) {
			images, objects := &fakeImages{}, &fakeObjects{}
			svc := service.NewRoomImageService(images, objects)

			_, err := svc.UploadAdminRoomImage(t.Context(), "phong-ban-cong", data, "")
			if !errors.Is(err, models.ErrInvalidInput) {
				t.Fatalf("UploadAdminRoomImage() error = %v, muốn ErrInvalidInput", err)
			}
			if len(objects.stored) != 0 {
				t.Errorf("đã ghi %d file dù ảnh sai", len(objects.stored))
			}
		})
	}
}

// Test này kiểm tra khi ghi dòng database lỗi thì file vừa ghi bị xóa, không để lại file mồ côi.
func TestUploadRoomImageRemovesFileWhenRowInsertFails(t *testing.T) {
	images := &fakeImages{appendErr: errors.New("db down")}
	objects := &fakeObjects{}
	svc := service.NewRoomImageService(images, objects)

	if _, err := svc.UploadAdminRoomImage(t.Context(), "phong-ban-cong", pngBytes(64), ""); err == nil {
		t.Fatal("UploadAdminRoomImage() error = nil, muốn lỗi khi ghi dòng thất bại")
	}
	if len(objects.deleted) != 1 || len(objects.stored) != 1 || objects.deleted[0] != firstKey(objects.stored) {
		t.Errorf("deleted = %v, stored = %v; muốn xóa đúng file vừa ghi", objects.deleted, objects.stored)
	}
}

// Test này kiểm tra đổi thứ tự chỉ được làm khi danh sách mã đủ và không trùng; sai thì không ghi gì.
func TestReorderRoomImagesRequiresCompleteUniqueList(t *testing.T) {
	cases := map[string][]int64{
		"thiếu ảnh":         {1},
		"thừa mã":           {1, 2, 99},
		"trùng mã":          {1, 1},
		"mã của phòng khác": {1, 3},
	}

	for name, ids := range cases {
		t.Run(name, func(t *testing.T) {
			images := &fakeImages{images: []models.RoomImage{{ID: 1}, {ID: 2}}}
			svc := service.NewRoomImageService(images, &fakeObjects{})

			_, err := svc.ReorderAdminRoomImages(t.Context(), "phong-ban-cong", ids)
			if !errors.Is(err, models.ErrInvalidInput) {
				t.Fatalf("ReorderAdminRoomImages() error = %v, muốn ErrInvalidInput", err)
			}
		})
	}
}

// Test này kiểm tra xóa ảnh: nếu kho lỗi thì dòng còn nguyên, để admin thử lại.
func TestDeleteRoomImageKeepsRowWhenStorageFails(t *testing.T) {
	images := &fakeImages{images: []models.RoomImage{{ID: 1, Key: "rooms/phong-ban-cong/a.jpg"}}}
	objects := &fakeObjects{deleteErr: errors.New("storage down")}
	svc := service.NewRoomImageService(images, objects)

	if err := svc.DeleteAdminRoomImage(t.Context(), "phong-ban-cong", 1); err == nil {
		t.Fatal("DeleteAdminRoomImage() error = nil, muốn lỗi khi kho lỗi")
	}
	if images.deleteRows != 0 || len(images.images) != 1 {
		t.Errorf("dòng đã bị xóa dù kho lỗi: deleteRows = %d", images.deleteRows)
	}
}

func firstKey(stored map[string][]byte) string {
	for key := range stored {
		return key
	}

	return ""
}
