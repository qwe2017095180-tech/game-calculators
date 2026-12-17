/* Simplified Chinese templates use 1-based parameter indices.
   Pass skill.params[level-1], cone.params[rank-1], or trace.params[0]. */
function formatDesc(desc, params = []) {
  if (Array.isArray(params?.[0])) params = params[0];
  return String(desc ?? '').replace(/#(\d+)\[(i|f\d+)\](%?)/g, (_, index, style, pct) => {
    const source = params?.[Number(index) - 1];
    if (source == null || !Number.isFinite(+source)) return '—';
    const value = Number(source) * (pct ? 100 : 1);
    // Preserve fractional multipliers even where the game template says [i].
    const decimals = Math.min(6, Math.max(style === 'i' ? 0 : Number(style.slice(1)), 4));
    return String(+value.toFixed(decimals)) + pct;
  });
}
