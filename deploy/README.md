# Настройка сервера

Уже сделана для https://chat.thatnerdguy.uz. Чтобы повторить на другом сервере, замените
домен в [nginx.conf](nginx.conf) и [deploy.yml](../.github/workflows/deploy.yml),
а в [known_hosts](known_hosts) положите вывод `ssh-keyscan -t ed25519 домен`.
Команды для Debian или Ubuntu, от `root`. Домен уже должен указывать на сервер: без HTTPS
браузер не даст доступ к микрофону и камере.

```bash
# Node.js, PM2, PostgreSQL, nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs postgresql nginx certbot python3-certbot-nginx
npm install -g pm2

# Отдельный пользователь: под ним работает чат и заходит GitHub
adduser --disabled-password --gecos "" chat
install -d -o chat -g chat /var/www/chat
install -d -o chat -g chat -m 700 /var/www/chat/shared /home/chat/.ssh

# База: пароль придумайте и впишите потом в .env
sudo -u postgres createuser --pwprompt chat
sudo -u postgres createdb --owner chat chat

# Чат поднимется сам после перезагрузки сервера
pm2 startup systemd -u chat --hp /home/chat
```

**Настройки** возьмите из [.env.example](../server/.env.example) и сохраните на сервере
в `/var/www/chat/shared/.env` (владелец `chat`, права `600`). Для `JWT_SECRET`
и `ENCRYPTION_KEY` создайте разные ключи командой `openssl rand -hex 32`, поставьте
`HOST=127.0.0.1`, `PORT=4300` и `CORS_ORIGIN=https://домен`, а `UPLOADS_DIR` не меняйте.

**Сайт и HTTPS.** Сначала сертификат, затем [nginx.conf](nginx.conf):

```bash
certbot certonly --nginx -d домен
mkdir -p /var/www/letsencrypt
cp nginx.conf /etc/nginx/sites-available/домен
ln -s /etc/nginx/sites-available/домен /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

**Доступ для GitHub.** Создайте отдельный ключ: `ssh-keygen -t ed25519 -f chat_deploy -N ""`.
Открытую часть, `chat_deploy.pub`, допишите в `/home/chat/.ssh/authorized_keys`, а закрытую,
файл `chat_deploy` целиком, добавьте в секреты репозитория под именем `SSH_KEY`: Settings →
Secrets and variables → Actions.

Копию базы и `shared/uploads` делайте вместе, а `ENCRYPTION_KEY` храните отдельно:
без него ни то, ни другое не прочитать.
