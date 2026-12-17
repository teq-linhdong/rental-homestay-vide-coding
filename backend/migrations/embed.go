// Package migrations nhúng các file SQL vào binary để chạy được ở mọi môi trường.
package migrations

import "embed"

// FS chứa toàn bộ file migration.
//
//go:embed *.sql
var FS embed.FS
