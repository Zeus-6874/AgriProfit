/**
 * AgriProfit response helpers.
 * Purpose: emit the API_CONTRACT success envelope `{ "data": ... }`.
 * Inputs: Express response, payload, optional status.
 * Side effects: writes the HTTP response.
 */

export function agpSendData(res, data, status = 200) {
  return res.status(status).json({ data });
}
