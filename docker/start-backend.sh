#!/bin/sh
set -eu

if [ ! -f .env ]; then
    cp .env.example .env
fi

composer install --no-interaction --prefer-dist --no-progress

if ! grep -Eq '^APP_KEY=.+$' .env; then
    php artisan key:generate
fi

php artisan migrate --force
php artisan db:seed --force
exec php artisan serve --no-reload --host=0.0.0.0 --port=8000
