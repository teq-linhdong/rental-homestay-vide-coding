SHELL := /bin/bash
.SHELLFLAGS := -euo pipefail -c
.DEFAULT_GOAL := help

-include .env
export

export GOTOOLCHAIN := go1.27.5

OAPI_CODEGEN_VERSION := v2.9.0
SQLC_VERSION := v1.31.1
GOLANGCI_LINT_VERSION := v2.16.0
LEFTHOOK_VERSION := v2.3.3
GITLEAKS_VERSION := v8.30.1
GOVULNCHECK_VERSION := v1.11.0

GO_INSTALL = GOBIN="$(CURDIR)/.bin" go install
PNPM = pnpm --dir frontend

.PHONY: help
help: ## Liệt kê các lệnh
	@grep -hE '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-18s %s\n", $$1, $$2}'

## --- Cài đặt ---

.PHONY: setup
setup: check-node tools ## Cài công cụ, thư viện, git hook và tạo .env
	@[ -f .env ] || cp .env.example .env
	$(PNPM) install --frozen-lockfile
	cd backend && go mod download
	$(PNPM) exec playwright install chromium
	@if git rev-parse --git-dir >/dev/null 2>&1; then .bin/lefthook install; else echo "Chưa có Git repo: chạy 'git init' rồi 'make hooks'."; fi

.PHONY: hooks
hooks: .bin/.lefthook-$(LEFTHOOK_VERSION) ## Cài git hook
	.bin/lefthook install

.PHONY: check-node
check-node:
	@node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a!==24||b<18){console.error("Cần Node 24.18 trở lên (đang dùng "+process.version+"). Chạy: nvm install"); process.exit(1)}'

.PHONY: tools
tools: go-tools .bin/.lefthook-$(LEFTHOOK_VERSION) .bin/.gitleaks-$(GITLEAKS_VERSION) ## Cài công cụ đã ghim phiên bản vào .bin

.PHONY: go-tools
go-tools: codegen-tools .bin/.golangci-lint-$(GOLANGCI_LINT_VERSION) .bin/.govulncheck-$(GOVULNCHECK_VERSION)

.PHONY: codegen-tools
codegen-tools: .bin/.oapi-codegen-$(OAPI_CODEGEN_VERSION) .bin/.sqlc-$(SQLC_VERSION)

# File đánh dấu chứa phiên bản, nên đổi phiên bản là công cụ được cài lại.
define install-tool
	@mkdir -p .bin && rm -f $(basename $(firstword $(subst -v, ,$@)))-v*
	$(GO_INSTALL) $(1)
	@touch $@
endef

.bin/.oapi-codegen-$(OAPI_CODEGEN_VERSION):
	$(call install-tool,github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@$(OAPI_CODEGEN_VERSION))
.bin/.sqlc-$(SQLC_VERSION):
	$(call install-tool,github.com/sqlc-dev/sqlc/cmd/sqlc@$(SQLC_VERSION))
.bin/.golangci-lint-$(GOLANGCI_LINT_VERSION):
	$(call install-tool,github.com/golangci/golangci-lint/v2/cmd/golangci-lint@$(GOLANGCI_LINT_VERSION))
.bin/.lefthook-$(LEFTHOOK_VERSION):
	$(call install-tool,github.com/evilmartians/lefthook/v2@$(LEFTHOOK_VERSION))
.bin/.gitleaks-$(GITLEAKS_VERSION):
	$(call install-tool,github.com/zricethezav/gitleaks/v8@$(GITLEAKS_VERSION))
.bin/.govulncheck-$(GOVULNCHECK_VERSION):
	$(call install-tool,golang.org/x/vuln/cmd/govulncheck@$(GOVULNCHECK_VERSION))

## --- Chạy ứng dụng ---

.PHONY: storage-up
storage-up: ## Chạy riêng MinIO (kho ảnh dev) và tạo bucket
	docker compose up --detach --wait minio
	@# minio-init chạy một lần rồi thoát, `up --wait` coi đó là lỗi nên phải dùng `run`.
	docker compose run --rm minio-init

.PHONY: dev
dev: db-migrate storage-up ## Chạy Postgres, MinIO, API và web để phát triển
	@$(MAKE) --no-print-directory -j2 dev-api dev-web

.PHONY: dev-api
dev-api:
	cd backend && go run ./cmd/api

.PHONY: dev-web
dev-web:
	$(PNPM) dev

.PHONY: db-up
db-up: ## Chạy riêng Postgres
	docker compose up --detach --wait postgres

.PHONY: db-migrate
db-migrate: db-up ## Áp dụng migration
	cd backend && go run ./cmd/migrate

.PHONY: db-seed
db-seed: db-migrate ## Nạp dữ liệu mẫu cho máy phát triển (chạy lại được)
	docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U $${POSTGRES_USER:-happyhome} -d $${POSTGRES_DB:-happyhome} < backend/seed/dev.sql

.PHONY: db-seed-kove
db-seed-kove: db-migrate ## Thêm phòng Kove Home và ẩn cơ sở mẫu (chạy lại được, không xóa dữ liệu)
	docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U $${POSTGRES_USER:-happyhome} -d $${POSTGRES_DB:-happyhome} < backend/seed/kove.sql

.PHONY: dev-mock
dev-mock: ## Chạy web với API giả, không cần backend
	docker compose --profile mock up --detach --wait mock-api
	API_INTERNAL_URL=http://localhost:4010 $(PNPM) dev

.PHONY: up
up: ## Chạy toàn bộ bằng Docker, giống môi trường thật
	docker compose --profile full up --build --detach --wait postgres minio minio-init api web

.PHONY: down
down: ## Dừng mọi container, giữ lại dữ liệu
	docker compose --profile full --profile mock down

## --- Sinh code ---

.PHONY: generate
generate: codegen-tools ## Sinh code từ openapi.yaml và SQL
	cd backend && ../.bin/oapi-codegen -config oapi-codegen.yaml openapi.yaml
	cd backend && ../.bin/sqlc generate
	$(PNPM) generate

GENERATED_CHECKSUM = find backend/internal frontend/src -type f \( -name '*.gen.*' -o -path '*/db/*' \) | sort | xargs cat | shasum

.PHONY: generate-check
generate-check: ## Báo lỗi nếu code sinh ra không khớp với nguồn
	@before=$$($(GENERATED_CHECKSUM)); $(MAKE) --no-print-directory generate; after=$$($(GENERATED_CHECKSUM)); \
	if [ "$$before" != "$$after" ]; then echo "Code sinh ra đã bị lệch và vừa được cập nhật. Hãy xem lại rồi commit."; exit 1; fi

## --- Kiểm tra ---

.PHONY: check
check: generate-check lint typecheck check-backend check-frontend ## Chạy mọi kiểm tra trước khi mở PR

.PHONY: lint
lint: check-node ## Prettier và ESLint frontend
	$(PNPM) format:check
	$(PNPM) lint

.PHONY: typecheck
typecheck: check-node ## tsc --noEmit frontend
	$(PNPM) typecheck

.PHONY: check-backend
check-backend: go-tools ## Lint, build, test backend
	cd backend && go mod tidy -diff
	cd backend && ../.bin/golangci-lint run ./...
	cd backend && go build ./...
	cd backend && go test -race ./...

.PHONY: check-frontend
check-frontend: check-node ## Test và build frontend
	$(PNPM) test
	$(PNPM) build

.PHONY: format
format: go-tools ## Tự sửa format và lỗi lint đơn giản
	cd backend && ../.bin/golangci-lint fmt ./... && ../.bin/golangci-lint run --fix ./...
	$(PNPM) lint --fix
	$(PNPM) format

.PHONY: e2e
e2e: up ## Chạy E2E trên bản Docker
	docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U $${POSTGRES_USER:-happyhome} -d $${POSTGRES_DB:-happyhome} < backend/seed/dev.sql
	docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U $${POSTGRES_USER:-happyhome} -d $${POSTGRES_DB:-happyhome} < backend/seed/e2e.sql
	E2E_BASE_URL=http://localhost:$${WEB_PORT:-3000} $(PNPM) e2e

.PHONY: audit
audit: go-tools ## Tìm lỗ hổng đã biết trong thư viện
	@# govulncheck cần đúng bản Go của dự án đứng đầu PATH, nếu không nó dùng bản cài trên máy.
	cd backend && PATH="$$(go env GOROOT)/bin:$$PATH" ../.bin/govulncheck ./...
	$(PNPM) audit --audit-level high

.PHONY: secrets
secrets: .bin/.gitleaks-$(GITLEAKS_VERSION) ## Quét secret trong lịch sử Git
	.bin/gitleaks git --redact --no-banner .
