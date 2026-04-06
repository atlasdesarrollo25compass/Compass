#!/bin/bash
# ============================================================
# Script de deploy para Compass-Point (DocManager)
# Ejecutar en el VPS como root o con sudo
# ============================================================

set -e

APP_NAME="compass-point"
APP_DIR="/opt/$APP_NAME"
APP_USER="compass"
NODE_VERSION="20"

echo "=========================================="
echo "  Deploy de Compass-Point (DocManager)"
echo "=========================================="

# ─── 1. Actualizar sistema ─────────────────────────────────
echo ""
echo "[1/8] Actualizando sistema..."
apt update && apt upgrade -y

# ─── 2. Instalar Node.js ───────────────────────────────────
echo ""
echo "[2/8] Instalando Node.js $NODE_VERSION..."
if ! command -v node &> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
  apt install -y nodejs
fi
echo "Node: $(node -v) | NPM: $(npm -v)"

# ─── 3. Instalar PostgreSQL ────────────────────────────────
echo ""
echo "[3/8] Instalando PostgreSQL..."
if ! command -v psql &> /dev/null; then
  apt install -y postgresql postgresql-contrib
fi
systemctl enable postgresql
systemctl start postgresql

# ─── 4. Configurar base de datos ───────────────────────────
echo ""
echo "[4/8] Configurando base de datos..."
DB_NAME="docmanager"
DB_USER="docmanager"
DB_PASS=$(openssl rand -hex 16)

# Crear usuario y base de datos si no existen
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

DATABASE_URL="postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME?schema=public"
echo "DATABASE_URL=$DATABASE_URL"

# ─── 5. Instalar PM2 y Nginx ───────────────────────────────
echo ""
echo "[5/8] Instalando PM2 y Nginx..."
npm install -g pm2
if ! command -v nginx &> /dev/null; then
  apt install -y nginx
fi
systemctl enable nginx

# ─── 6. Crear usuario y directorio de la app ───────────────
echo ""
echo "[6/8] Configurando directorio de la app..."
id -u $APP_USER &>/dev/null || useradd -m -s /bin/bash $APP_USER
mkdir -p $APP_DIR
mkdir -p $APP_DIR/uploads

# ─── 7. Crear archivo .env ─────────────────────────────────
echo ""
echo "[7/8] Creando archivo .env..."
NEXTAUTH_SECRET=$(openssl rand -base64 32)

cat > $APP_DIR/.env << EOF
# ─── Database ─────────────────────────────────────────────
DATABASE_URL="$DATABASE_URL"

# ─── NextAuth ─────────────────────────────────────────────
NEXTAUTH_URL="http://$(curl -s ifconfig.me):3000"
NEXTAUTH_SECRET="$NEXTAUTH_SECRET"

# ─── File Storage ─────────────────────────────────────────
UPLOADS_DIR="$APP_DIR/uploads"

# ─── Node ─────────────────────────────────────────────────
NODE_ENV="production"
PORT=3000
EOF

echo "Archivo .env creado en $APP_DIR/.env"

# ─── 8. Configurar Nginx ───────────────────────────────────
echo ""
echo "[8/8] Configurando Nginx..."
cat > /etc/nginx/sites-available/$APP_NAME << 'NGINX'
server {
    listen 80;
    server_name _;

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx

# ─── Permisos ──────────────────────────────────────────────
chown -R $APP_USER:$APP_USER $APP_DIR

echo ""
echo "=========================================="
echo "  ✅ Servidor preparado!"
echo "=========================================="
echo ""
echo "Credenciales de la base de datos:"
echo "  DB: $DB_NAME"
echo "  User: $DB_USER"
echo "  Pass: $DB_PASS"
echo "  URL: $DATABASE_URL"
echo ""
echo "NEXTAUTH_SECRET: $NEXTAUTH_SECRET"
echo ""
echo "Próximos pasos:"
echo "  1. Desde tu máquina local, ejecuta:"
echo "     npm run build"
echo "  2. Sube los archivos al VPS:"
echo "     rsync -avz --exclude node_modules --exclude .git ./ usuario@IP:$APP_DIR/"
echo "  3. En el VPS, ejecuta:"
echo "     cd $APP_DIR && npm install --production"
echo "     npx prisma migrate deploy"
echo "     npx prisma db seed  (si tienes seed)"
echo "     pm2 start npm --name $APP_NAME -- start"
echo "     pm2 save && pm2 startup"
echo ""
echo "La app estará disponible en: http://$(curl -s ifconfig.me)"
echo "=========================================="
