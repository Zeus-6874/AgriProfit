/**
 * AgriProfit Vercel function entry.
 * Purpose: expose the Express app as a serverless handler. All /api traffic is
 * rewritten here by vercel.json; the app itself never calls listen().
 * Inputs: Vercel request/response.
 * Side effects: handled by the Express app.
 */
import { agpCreateApp } from '../backend/src/app.js';

const agpServerlessApp = agpCreateApp();

export default agpServerlessApp;
