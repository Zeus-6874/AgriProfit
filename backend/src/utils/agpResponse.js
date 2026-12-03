/**
 * AgriProfit response helpers.
 * Purpose: emit the API_CONTRACT success envelope `{ "data": ... }`.
 * Inputs: Express response, payload, optional status.
 * Side effects: writes the HTTP response.
 */

export function agpSendData(res, data, status = 200) {
  return res.status(status).json({ data });
}

/**
 * Emit the API_CONTRACT list envelope `{ data: [], meta: { page, limit, total } }`.
 * Extra meta keys (for example isSimulated) are merged in unchanged.
 */
export function agpSendList(res, items, meta = {}, status = 200) {
  return res.status(status).json({ data: items, meta });
}
