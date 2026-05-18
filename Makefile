PNPM ?= npx pnpm@9.15.4

.PHONY: install lint typecheck test build go-test db-generate

install:
	$(PNPM) install

lint:
	$(PNPM) lint

typecheck:
	$(PNPM) typecheck

test:
	$(PNPM) test
	cd cli && go test ./...

build:
	$(PNPM) build

go-test:
	cd cli && go test ./...

db-generate:
	$(PNPM) db:generate
