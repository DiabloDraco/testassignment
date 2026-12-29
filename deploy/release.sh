#!/usr/bin/env bash
# Включает новую версию. Запускается на сервере из GitHub Actions:
#   bash -s -- <папка чата> <версия> < deploy/release.sh
# Архив к этому времени уже лежит в <папка чата>/incoming/<версия>.tar.gz
set -euo pipefail

home=${1:?Не указана папка чата}
version=${2:?Не указана версия}
keep=5

release="$home/releases/$version"
archive="$home/incoming/$version.tar.gz"
current="$home/current"

fail() {
  echo "Ошибка: $*" >&2
  exit 1
}

for tool in node pm2 curl; do
  command -v "$tool" > /dev/null || fail "на сервере не найден $tool"
done
[ -f "$home/shared/.env" ] || fail "нет $home/shared/.env, см. deploy/README.md"
mkdir -p "$home/releases" "$home/shared/uploads"

port=$(sed -n 's/^PORT=\([0-9]*\).*/\1/p' "$home/shared/.env" | tail -1)
port=${port:-3000}

# Ссылка меняется одним действием: ни на миг не остаёмся без версии
switch_to() {
  ln -sfn "$1" "$current.next"
  node -e 'fs.renameSync(process.argv[1], process.argv[2])' "$current.next" "$current"
}

start() {
  CHAT_HOME="$home" pm2 startOrRestart "$current/deploy/ecosystem.config.cjs" --update-env
}

# Порт открывается, только когда база ответила и ключ шифрования подошёл.
# Без входа правильный ответ 401
healthy() {
  local code
  for _ in $(seq 30); do
    sleep 1
    code=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$port/api/auth/me" || true)
    [ "$code" = 401 ] && return 0
  done
  return 1
}

[ -f "$archive" ] || fail "нет архива $archive"

previous=$(readlink "$current" || true)

rm -rf "$release"
mkdir "$release"
if ! tar -xzf "$archive" -C "$release"; then
  rm -rf "$release"
  fail "архив не распаковался"
fi
rm -f "$archive"

switch_to "$release"
if ! { start && healthy; }; then
  pm2 logs chat --lines 40 --nostream || true
  if [ -n "$previous" ] && [ "$previous" != "$release" ] && [ -d "$previous" ]; then
    echo "Новая версия не запустилась, возвращаю прежнюю"
    switch_to "$previous"
    start && healthy || echo "Прежняя версия тоже не отвечает" >&2
    rm -rf "$release"
  fi
  fail "версия $version не запустилась"
fi

# Чтобы процесс поднялся и после перезагрузки сервера
pm2 save

# Несколько прошлых версий оставляем, чтобы было куда вернуться
ls -1dt "$home"/releases/*/ | tail -n +$((keep + 1)) | while read -r old; do
  [ "${old%/}" = "$release" ] || rm -rf "$old"
done
echo "Работает версия $version"
