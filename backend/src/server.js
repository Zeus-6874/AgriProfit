/**
 * AgriProfit local server entry.
 * Purpose: connect to the database and listen on a loopback address for local
 * development. Vercel uses api/index.js instead.
 * Inputs: PORT, HOST, MONGODB_URI from the environment.
 * Side effects: opens a database connection and a listening socket.
 */
import 'dotenv/config';
import { agpCreateApp } from './app.js';
import { agpConnectDb } from './config/agpDb.js';

// Number(...) first: an inherited PORT of "0" or "" must not rebind the API
// to an ephemeral port during local runs.
const agpPort = Number(process.env.PORT) || 5000;
const agpHost = process.env.HOST || '127.0.0.1';
const agpServerApp = agpCreateApp();

async function agpStartServer() {
  try {
    await agpConnectDb();
    console.log('[agp] database connected');
  } catch (error) {
    console.warn('[agp] database not connected:', error?.message || error);
  }

  agpServerApp.listen(agpPort, agpHost, () => {
    console.log(`[agp] API listening on http://${agpHost}:${agpPort}/api`);
  });
}

agpStartServer();
