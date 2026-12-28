const { resolve } = require('node:path');

// Файл лежит в releases/<версия>/deploy, а папка чата на три уровня выше
const home = process.env.CHAT_HOME ?? resolve(__dirname, '../../..');

module.exports = {
  apps: [
    {
      name: 'chat',
      // current всегда указывает на свежую версию
      script: `${home}/current/server/dist/main.js`,
      // Отсюда сервер берёт .env и uploads: при выкладке их никто не трогает
      cwd: `${home}/shared`,
      // Один процесс: кто в сети и комнаты сокетов живут в его памяти
      exec_mode: 'fork',
      instances: 1,
      env: { NODE_ENV: 'production' },
      // Время, чтобы закрыть сокеты и соединения с базой
      kill_timeout: 10_000,
      exp_backoff_restart_delay: 200,
      time: true,
    },
  ],
};
