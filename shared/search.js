export function filterStrategies(rows, query = '', category = '') {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(row => (!category || row.category === category) &&
    tokens.every(token => [row.title,row.category,row.timeframe,row.summary,row.setup,row.trigger,row.invalidation,row.target,row.caveat].join(' ').toLowerCase().includes(token)));
}
