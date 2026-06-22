import { createApp } from './app.js';
import { config } from './config/index.js';
import { seedAdminUser } from './services/auth/auth.service.js';
import { startServer } from './lib/port.js';

async function main(): Promise<void> {
  await seedAdminUser();

  const app = createApp();
  const { port } = await startServer(app, config.port);

  console.log(`
╔══════════════════════════════════════════════════════╗
║   Audio Reactive AI Experience - API Server            ║
║   Port: ${String(port).padEnd(43)}║
║   Environment: ${config.env.padEnd(33)}║
║   Supabase: ${(config.isSupabaseConfigured ? 'Connected' : 'Local Mode').padEnd(36)}║
╚══════════════════════════════════════════════════════╝
  `);

  if (port !== config.port) {
    console.warn(`[Server] Running on port ${port} (PORT=${config.port} was busy)`);
  }
}

main().catch((err) => {
  console.error('[Server] Failed to start:', err.message);
  process.exit(1);
});
