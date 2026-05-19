PNPM ?= npx pnpm@9.15.4

.PHONY: install lint typecheck test build go-test db-generate validate validate-ci test-postgres

install:
	$(PNPM) install

lint:
	$(PNPM) lint

typecheck:
	$(PNPM) typecheck

test:
	$(PNPM) test
	cd cli && go test ./...

validate:
	$(PNPM) validate

validate-ci:
	$(PNPM) validate:ci

test-postgres:
	$(PNPM) test:postgres

build:
	$(PNPM) build

go-test:
	cd cli && go test ./...

db-generate:
	$(PNPM) db:generate
