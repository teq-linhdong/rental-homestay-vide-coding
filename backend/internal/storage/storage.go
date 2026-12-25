// Package storage lưu file ảnh vào kho tương thích S3. Lớp này không biết phòng hay đơn.
package storage

import (
	"bytes"
	"context"
	"fmt"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// ObjectStorage ghi và xóa file theo khóa.
type ObjectStorage interface {
	// Put ghi file đè lên khóa đã có.
	Put(ctx context.Context, key, contentType string, body []byte) error
	// Delete xóa file. Khóa không tồn tại vẫn không báo lỗi, để thao tác xóa thử lại được.
	Delete(ctx context.Context, key string) error
}

// S3Config là thông tin kết nối tới bucket.
type S3Config struct {
	Endpoint        string
	Region          string
	Bucket          string
	AccessKeyID     string
	SecretAccessKey string
}

// S3 là ObjectStorage trên API S3. Dùng path-style để chạy được với MinIO.
type S3 struct {
	client *s3.Client
	bucket string
}

// NewS3 tạo client. Không kết nối ngay, nên lỗi mạng hiện ở lần ghi đầu tiên.
func NewS3(cfg S3Config) *S3 {
	client := s3.New(s3.Options{
		BaseEndpoint: aws.String(cfg.Endpoint),
		Region:       cfg.Region,
		Credentials:  credentials.NewStaticCredentialsProvider(cfg.AccessKeyID, cfg.SecretAccessKey, ""),
		UsePathStyle: true,
		// R2 và MinIO không nhận checksum tự động của SDK mới ở mọi thao tác; chỉ gửi khi bên kia yêu cầu.
		RequestChecksumCalculation: aws.RequestChecksumCalculationWhenRequired,
	})

	return &S3{client: client, bucket: cfg.Bucket}
}

// Put ghi file lên bucket.
func (s *S3) Put(ctx context.Context, key, contentType string, body []byte) error {
	_, err := s.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(s.bucket),
		Key:           aws.String(key),
		Body:          bytes.NewReader(body),
		ContentLength: aws.Int64(int64(len(body))),
		ContentType:   aws.String(contentType),
	})
	if err != nil {
		return fmt.Errorf("put object %s: %w", key, err)
	}

	return nil
}

// Delete xóa file khỏi bucket.
func (s *S3) Delete(ctx context.Context, key string) error {
	_, err := s.client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(s.bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return fmt.Errorf("delete object %s: %w", key, err)
	}

	return nil
}
