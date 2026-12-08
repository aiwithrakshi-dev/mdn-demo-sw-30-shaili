/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cron from 'node-cron';
import { createServer } from 'http';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { publicPlatformScript } from './publicConfig';
import { appRouter } from '../routers';
import { createContext } from './context';
import { serveStatic, setupVite } from './vite';
import { authRouter } from '../src/routes/auth';
import { brandsRouter } from '../src/routes/brands';
import { writingRouter } from '../src/routes/writing';
import { platformRouter } from '../src/routes/platform';
import { registerMcpEndpoint } from '../src/routes/mcp';
import { CREDIT } from '../../shared/credits';
import { seedDemoData } from '../src/db/seed';

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(cookieParser());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Mandatory mydesignnexus attribution header & extension CORS
  app.use((req, res, next) => {
    res.setHeader('X-Built-By', CREDIT.watermark);
    const origin = req.headers.origin;
    if (origin && origin.startsWith('chrome-extension://')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });

  app.get('/api/health', (_req, res) =>
    res.json({ status: 'ok', app: 'Shaili', builtBy: CREDIT.watermark })
  );
  app.get('/api/platform/config.js', (_req, res) => {
    res.set('Cache-Control', 'no-store').type('application/javascript').send(publicPlatformScript());
  });

  // Shaili REST API v1
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/brands', brandsRouter);
  app.use('/api/v1', writingRouter);
  app.use('/api/v1', platformRouter);

  // Shaili stateless MCP v2 endpoint
  registerMcpEndpoint(app);

  // Preserve starter tRPC endpoint if called
  app.use(
    '/api/trpc',
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Development uses Vite; production serves built static assets
  if (process.env.NODE_ENV === 'development') {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Background cron: clean expired link codes hourly
  cron.schedule('0 * * * *', () => {
    console.info(`[cron] Shaili hourly maintenance tick · ${CREDIT.watermark}`);
  });

  const port = Number(process.env.PORT || '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  server.on('error', error => {
    console.error('Server failed:', error.message);
    process.exit(1);
  });

  server.listen(port, '0.0.0.0', () => {
    console.info(`Shaili listening on port ${port} — ${CREDIT.line}`);
    // Ensure demo data is seeded on first boot (non-blocking, idempotent)
    seedDemoData({ resetDemo: false }).catch(err => {
      console.warn('[boot] seed check skipped:', err?.message || err);
    });
  });
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
