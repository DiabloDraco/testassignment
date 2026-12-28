#!/usr/bin/env bash
# Собирает архив для сервера: собранный сервер с зависимостями и готовый веб.
#   bash deploy/pack.sh <куда положить архив>
set -euo pipefail

target=$(cd "$(dirname "${1:?Не указан архив}")" && pwd)/$(basename "$1")
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

npm run build -w server
npm run build -w web

mkdir "$stage/server"
cp package.json package-lock.json "$stage/"
cp server/package.json "$stage/server/"
cp -R server/dist "$stage/server/dist"
cp -R web/dist "$stage/web"
mkdir "$stage/deploy"
cp deploy/ecosystem.config.cjs "$stage/deploy/"
# Только то, что нужно серверу в работе: без мобилки, сборки и тестов
(cd "$stage" && npm ci -w server --omit=dev --ignore-scripts --no-audit --no-fund)

# mktemp закрывает папку от всех, а веб из неё должен читать nginx
chmod 755 "$stage"
tar -czf "$target" -C "$stage" .
