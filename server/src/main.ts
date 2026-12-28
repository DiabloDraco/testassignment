import { existsSync } from 'node:fs';
import { readConfig } from './config/config.js';
import { logger } from './utils/logger.js';
import { createChatServer } from './server.js';

// Переменные окружения важнее того, что записано в .env
if (existsSync('.env')) process.loadEnvFile('.env');

const config = readConfig(process.env);
const server = await createChatServer(config);

server.http.listen(config.port, config.host, () =>
  logger.info(`Сервер слушает порт ${config.port}`),
);

let stopping = false;
const stop = () => {
  if (stopping) return;
  stopping = true;
  void server.close().then(
    () => process.exit(0),
    (error) => {
      logger.error(error);
      process.exit(1);
    },
  );
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
