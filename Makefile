.PHONY: help setup dev build start stop clean lint test

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── Setup ───────────────────────────────────────────────

setup: ## First-time setup: install deps
	npm install
	@echo "✅ Frontend ready — run 'make dev'"

# ─── Development ──────────────────────────────────────────

dev: ## Start dev server
	npm run dev

build: ## Build for production
	npm run build

start: ## Start production server (port 3000)
	npm run start

stop: ## Kill any running next processes
	@pkill -f "next dev" 2>/dev/null || true
	@pkill -f "next start" 2>/dev/null || true

# ─── Code Quality ─────────────────────────────────────────

lint: ## Lint
	npm run lint

test: ## Run tests (none yet — placeholder)
	@echo "No tests configured yet"

# ─── Utilities ────────────────────────────────────────────

clean: ## Remove .next, node_modules, and reinstall
	rm -rf .next node_modules
	npm install

typecheck: ## Type-check without building
	npx tsc --noEmit
