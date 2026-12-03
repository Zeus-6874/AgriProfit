/**
 * AgriProfit async route wrapper.
 * Purpose: forward rejected promises from async handlers to the error
 * middleware, which Express 4 does not do on its own.
 * Inputs: an async Express handler.
 * Side effects: none.
 */

export function agpAsyncHandler(handler) {
  return function agpAsyncRoute(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
