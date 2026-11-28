FROM php:8.3-cli

# Install dependensi sistem & ekstensi PHP untuk Laravel + MySQL
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    libzip-dev \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    ca-certificates \
    && docker-php-ext-install pdo_mysql zip gd mbstring xml bcmath \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copy seluruh source code Laravel
COPY . .

# Install dependensi PHP production
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader

# Pastikan permission storage & cache aman
RUN chmod -R 775 storage bootstrap/cache

# Jalankan migrasi & start server di port Render
CMD php artisan config:clear \
    && php artisan route:clear \
    && php artisan migrate --force \
    && php artisan serve --host=0.0.0.0 --port=${PORT:-10000}