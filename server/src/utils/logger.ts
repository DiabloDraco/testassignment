const write =
  (print: (...data: unknown[]) => void, level: string) =>
  (message: unknown): void =>
    print(new Date().toISOString(), level, message);

export const logger = {
  info: write(console.log, 'INFO'),
  warn: write(console.warn, 'WARN'),
  error: write(console.error, 'ERROR'),
};
