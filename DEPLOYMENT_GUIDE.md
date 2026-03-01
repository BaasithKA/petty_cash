# Petty Cash App — Requirements & Deployment Guide
## PT. UFUK HIJAU ENERGI

---

## System Requirements

### Backend (Laravel 12)

| Requirement | Version |
|---|---|
| **PHP** | ≥ 8.2 |
| **Composer** | ≥ 2.x |
| **PostgreSQL** | ≥ 14 (recommended) |
| **SQLite** | 3.x (dev only) |
| **PHP Extensions** | `pdo`, `pdo_pgsql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `gd` or `imagick` |

#### Composer Packages

| Package | Version | Purpose |
|---|---|---|
| `laravel/framework` | ^12.0 | Core framework |
| `laravel/sanctum` | ^4.0 | API token auth |
| `spatie/laravel-permission` | ^7.2 | RBAC (roles & permissions) |
| `spatie/laravel-activitylog` | ^4.12 | Audit trail |
| `spatie/laravel-medialibrary` | ^11.21 | File uploads (signatures, proofs) |
| `barryvdh/laravel-dompdf` | ^3.1 | Voucher PDF generation |
| `maatwebsite/excel` | ^3.1 | Excel report export |

---

### Frontend (Next.js)

| Requirement | Version |
|---|---|
| **Node.js** | ≥ 18.x |
| **npm** | ≥ 9.x |

#### NPM Packages

| Package | Version | Purpose |
|---|---|---|
| `next` | 16.1.6 | React framework |
| `react` / `react-dom` | 19.2.3 | UI library |
| `axios` | ^1.13 | HTTP client |
| `recharts` | ^3.7 | Dashboard charts |
| `react-hook-form` | ^7.71 | Form validation |
| `zod` | ^4.3 | Schema validation |
| `signature_pad` | ^5.1 | Digital signatures |
| `lucide-react` | ^0.575 | Icons |

---

## Option A: Deploy to VPS / Server Hosting

> Best for full control — backend + frontend on one server.

### 1. Server Setup

```bash
# Ubuntu/Debian
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx php8.2-fpm php8.2-pgsql php8.2-mbstring php8.2-xml \
    php8.2-curl php8.2-gd php8.2-zip php8.2-bcmath php8.2-tokenizer \
    postgresql postgresql-contrib composer nodejs npm git unzip
```

### 2. Create Database

```bash
sudo -u postgres psql
```
```sql
CREATE DATABASE petty_cash;
CREATE USER petty_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE petty_cash TO petty_user;
\q
```

### 3. Deploy Backend

```bash
# Clone project
cd /var/www
git clone <your-repo-url> petty-cash
cd petty-cash/backend

# Install dependencies
composer install --optimize-autoloader --no-dev

# Configure environment
cp .env.example .env
php artisan key:generate
```

Edit `/var/www/petty-cash/backend/.env`:
```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.yourdomain.com

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=petty_cash
DB_USERNAME=petty_user
DB_PASSWORD=your_secure_password

SANCTUM_STATEFUL_DOMAINS=yourdomain.com
SESSION_DOMAIN=.yourdomain.com

APP_FRONTEND_URL=https://yourdomain.com
```

```bash
# Run migrations & seed
php artisan migrate --seed --force
php artisan optimize
php artisan storage:link

# Set permissions
sudo chown -R www-data:www-data storage bootstrap/cache
sudo chmod -R 775 storage bootstrap/cache
```

### 4. Nginx Config — Backend API

Create `/etc/nginx/sites-available/petty-cash-api`:

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    root /var/www/petty-cash/backend/public;

    index index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }

    client_max_body_size 10M;
}
```

```bash
sudo ln -s /etc/nginx/sites-available/petty-cash-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 5. Deploy Frontend on Same Server

```bash
cd /var/www/petty-cash/frontend

# Create production env
echo "NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api" > .env.production

# Build
npm ci
npm run build
```

#### Option 5a: Run with PM2 (recommended)

```bash
sudo npm install -g pm2
pm2 start npm --name "petty-cash-frontend" -- start
pm2 save
pm2 startup
```

Nginx config for frontend (`/etc/nginx/sites-available/petty-cash-frontend`):

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 6. Add SSL (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
```

---

## Option B: Deploy Frontend to Vercel + Backend to Server

> Best for easy frontend hosting with automatic deployments.

### 1. Backend — Deploy to Server

Follow Steps 1–4 from Option A above to set up the Laravel backend on your VPS.

### 2. Frontend — Deploy to Vercel

#### Push to GitHub

```bash
cd d:\FIX\frontend
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/petty-cash-frontend.git
git push -u origin main
```

#### Configure Vercel

1. Go to [vercel.com](https://vercel.com) → **Import Project** → select your GitHub repo
2. **Framework Preset**: Next.js (auto-detected)
3. **Environment Variables** — add:

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com/api` |

4. Click **Deploy**

#### Update Backend CORS

In your server's `.env`, update:

```env
APP_FRONTEND_URL=https://your-app.vercel.app
SANCTUM_STATEFUL_DOMAINS=your-app.vercel.app
```

In `app/Http/Middleware/CorsMiddleware.php`, ensure the Vercel domain is allowed:

```php
$allowedOrigins = [
    env('APP_FRONTEND_URL', 'http://localhost:3000'),
    'https://your-app.vercel.app',
];
```

Then run:
```bash
php artisan optimize:clear
```

---

## Post-Deployment Checklist

- [ ] `APP_DEBUG=false` in production `.env`
- [ ] `APP_URL` set to actual backend domain
- [ ] PostgreSQL database created and migrated
- [ ] `php artisan migrate --seed --force` run
- [ ] `php artisan optimize` run
- [ ] `php artisan storage:link` run
- [ ] SSL certificates installed
- [ ] CORS configured for frontend domain
- [ ] `NEXT_PUBLIC_API_URL` points to backend API
- [ ] Test login with demo accounts
- [ ] Change demo account passwords for production!

---

## Default Demo Accounts

> ⚠️ **Change these passwords immediately in production!**

| Role | Email | Password |
|---|---|---|
| Admin | admin@ufuk.co.id | password123 |
| Requester | requester@ufuk.co.id | password123 |
| Owner | owner@ufuk.co.id | password123 |
| Accountant | finance@ufuk.co.id | password123 |

---

## Quick Reference Commands

```bash
# Backend
php artisan migrate --seed --force    # Setup database
php artisan optimize                  # Cache config/routes
php artisan optimize:clear            # Clear all caches
php artisan storage:link              # Create storage symlink

# Frontend
npm ci                                # Install exact deps
npm run build                         # Production build
npm start                             # Start production server
npm run dev                           # Start dev server
```
