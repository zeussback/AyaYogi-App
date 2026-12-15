import { loadConfig } from './config.js';
import { buildApp } from './app.js';

const config = loadConfig();
const app = await buildApp(config);

const shutdown = async () => {
  await app.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

try {
  await app.listen({ port: config.port, host: config.host });
  console.log(`AyaYogi API çalışıyor: http://localhost:${config.port}`);
} catch (error) {
  console.error('API başlatılamadı:', error);
  process.exit(1);
}
