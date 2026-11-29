
export function parseId(value) {
  return /^\d+$/.test(String(value)) && Number(value) > 0 ? Number(value) : null;
}


export function parsePagination(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) return null;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return null;
  return { page, limit, offset: (page - 1) * limit };
}

export function pageResult(data, total, { page, limit }) {
  return { data, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}


export function likePattern(text) {
  return `%${String(text).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export const cleanString = (v) => (typeof v === 'string' ? v.trim() : '');

export const isPositiveNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
