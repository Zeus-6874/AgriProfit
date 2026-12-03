/**
 * AgriProfit Express application.
 * Purpose: build the app without listening so the same instance can serve a
 * local Node process and a Vercel function (SYSTEM_ARCHITECTURE).
 * Inputs: none.
 * Side effects: registers middleware on a new app instance.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { agpRoutes } from './routes/agpRoutes.js';
import { agpNotFound } from './middleware/agpNotFound.js';
import { agpErrorHandler } from './middleware/agpErrorHandler.js';

export function agpCreateApp() {
  const app = express();

  app.disable('x-powered-by');
  // Vercel terminates TLS in front of the function, so the client address and
  // rate-limit key come from X-Forwarded-For on that single hop.
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', agpRoutes);

  app.use(agpNotFound);
  app.use(agpErrorHandler);

  return app;
}

export const agpApp = agpCreateApp();

export default agpApp;
