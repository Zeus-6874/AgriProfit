/**
 * AgriProfit health controller.
 * Purpose: report service and database state at GET /api/health without
 * exposing secrets. Attempts a connection when one is not yet established so a
 * cold start does not report a false negative.
 * Inputs: Express request/response.
 * Side effects: may open the database connection.
 */
import { agpConnectDb, agpDbSnapshot } from '../config/agpDb.js';

export async function agpGetHealth(req, res) {
  let database = agpDbSnapshot();

  if (database !== 'up') {
    try {
      await agpConnectDb();
      database = agpDbSnapshot();
    } catch {
      database = 'down';
    }
  }

  const status = database === 'up' ? 'ok' : 'degraded';
  return res.status(database === 'up' ? 200 : 503).json({ status, database });
}
