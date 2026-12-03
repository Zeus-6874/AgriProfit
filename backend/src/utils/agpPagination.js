/**
 * AgriProfit pagination helper.
 * Purpose: one clamp for the page/limit contract (default 20, max 50) shared by
 * every list endpoint.
 * Inputs: a query object with optional page and limit.
 * Outputs: {page, limit, skip}. Side effects: none.
 */
export const AGP_PAGE_LIMIT_DEFAULT = 20;
export const AGP_PAGE_LIMIT_MAX = 50;

export function agpPagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const requested = Number.parseInt(query.limit, 10) || AGP_PAGE_LIMIT_DEFAULT;
  const limit = Math.min(Math.max(1, requested), AGP_PAGE_LIMIT_MAX);

  return { page, limit, skip: (page - 1) * limit };
}

export function agpPaginationMeta(page, limit, total) {
  return { page, limit, total };
}
