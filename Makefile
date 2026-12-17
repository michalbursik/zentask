.PHONY: local-check check-frontend check-backend

local-check: check-frontend check-backend

check-frontend:
	npm run lint
	npm run format:check
	npm run typecheck
	npm test -- --ci

check-backend:
	docker compose exec -T backend vendor/bin/pint --test
	docker compose exec -T backend php artisan test
