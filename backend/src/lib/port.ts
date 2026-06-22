import { createServer, type Server } from 'http';
import type { Application } from 'express';

export function startServer(
  app: Application,
  preferredPort: number,
  host = '0.0.0.0'
): Promise<{ server: Server; port: number }> {
  return new Promise((resolve, reject) => {
    const server = createServer(app);

    const attempt = (port: number, retriesLeft: number) => {
      const onError = (err: NodeJS.ErrnoException) => {
        server.removeListener('error', onError);

        if (err.code === 'EADDRINUSE' && retriesLeft > 0) {
          console.warn(`[Server] Port ${port} is busy, trying ${port + 1}...`);
          server.close(() => attempt(port + 1, retriesLeft - 1));
          return;
        }

        if (err.code === 'EADDRINUSE') {
          reject(
            new Error(
              `Port ${preferredPort} is in use. Run: npm run free-port\n` +
                `Or: node scripts/free-port.js ${preferredPort}`
            )
          );
          return;
        }

        reject(err);
      };

      server.once('error', onError);

      server.listen(port, host, () => {
        server.removeListener('error', onError);
        resolve({ server, port });
      });
    };

    attempt(preferredPort, 5);
  });
}
