package handler

import (
	"bytes"
	"errors"
	"mime/multipart"
	"testing"

	"happy-home/backend/internal/models"
)

type formField struct {
	name  string
	value []byte
}

func TestReadRoomImageForm(t *testing.T) {
	t.Parallel()

	file := formField{"file", []byte("anh")}

	cases := []struct {
		name    string
		fields  []formField
		wantErr bool
	}{
		{"file và mô tả", []formField{file, {"alt", []byte("Ban công")}}, false},
		{"file đúng 5 MB", []formField{{"file", make([]byte, maxRoomImageFileBytes)}}, false},
		{"file quá 5 MB", []formField{{"file", make([]byte, maxRoomImageFileBytes+1)}}, true},
		{"mô tả quá dài", []formField{file, {"alt", make([]byte, maxRoomImageAltBytes+1)}}, true},
		{"mô tả không phải UTF-8", []formField{file, {"alt", []byte{0xff, 0xfe}}}, true},
		{"thiếu file", []formField{{"alt", []byte("Ban công")}}, true},
		{"trường lạ", []formField{file, {"khac", []byte("x")}}, true},
		{"hai file", []formField{file, file}, true},
	}

	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			t.Parallel()

			var body bytes.Buffer
			writer := multipart.NewWriter(&body)
			for _, field := range testCase.fields {
				part, err := writer.CreateFormField(field.name)
				if err != nil {
					t.Fatalf("CreateFormField() error = %v", err)
				}
				if _, err := part.Write(field.value); err != nil {
					t.Fatalf("Write() error = %v", err)
				}
			}
			if err := writer.Close(); err != nil {
				t.Fatalf("Close() error = %v", err)
			}

			data, _, err := readRoomImageForm(multipart.NewReader(&body, writer.Boundary()))

			if testCase.wantErr {
				if !errors.Is(err, models.ErrInvalidInput) {
					t.Fatalf("error = %v, want ErrInvalidInput", err)
				}

				return
			}
			if err != nil {
				t.Fatalf("error = %v", err)
			}
			if !bytes.Equal(data, testCase.fields[0].value) {
				t.Fatalf("data = %d bytes, want %d", len(data), len(testCase.fields[0].value))
			}
		})
	}
}
