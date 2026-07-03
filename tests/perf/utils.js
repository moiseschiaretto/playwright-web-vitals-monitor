export function mediana(arr) {
  const a = arr.filter(n => Number.isFinite(n)).slice().sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

export const msParaSeg = (ms) => (ms == null ? '-' : (ms / 1000).toFixed(2));