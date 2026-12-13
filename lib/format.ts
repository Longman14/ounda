const MB = 1024 ** 2;
const GB = 1024 ** 3;
const TB = 1024 ** 4;

export function formatBytes(value: number, base = 1024): string {
  let bytes = Math.max(0, value || 0);
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let unit = 0;
  while (bytes >= base && unit < units.length - 1) {
    bytes /= base;
    unit += 1;
  }
  const digits = unit === 0 ? 0 : bytes >= 100 ? 0 : bytes >= 10 ? 1 : 2;
  return `${bytes.toFixed(digits)} ${units[unit]}`;
}

export function formatCount(value: number): string {
  return (value || 0).toLocaleString();
}

export function formatPercent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 1000) / 10 : 0;
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.round(milliseconds / 1000));
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function formatDate(milliseconds: number): string {
  return milliseconds
    ? new Date(milliseconds).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';
}

export function timeAgo(milliseconds: number): string {
  const days = (Date.now() - milliseconds) / 86_400_000;
  if (days < 1) return 'Today';
  if (days < 31) return `${Math.floor(days)}d ago`;
  if (days < 365) return `${Math.floor(days / 30.4)} mo ago`;
  const years = days / 365;
  return `${years < 10 ? years.toFixed(1) : Math.floor(years)} yr ago`;
}

export function shortPath(value: string, limit = 64): string {
  if (value.length <= limit) return value;
  const head = Math.ceil(limit * 0.4);
  return `${value.slice(0, head)}…${value.slice(-(limit - head - 1))}`;
}

export function displayPath(value: string, home?: string): string {
  if (
    home &&
    value.toLowerCase().startsWith(home.toLowerCase()) &&
    (value.length === home.length || /[\\/]/.test(value[home.length]))
  ) {
    return `~${value.slice(home.length)}`;
  }
  return value;
}

export function basename(value: string): string {
  return value.slice(Math.max(value.lastIndexOf('/'), value.lastIndexOf('\\')) + 1);
}

export function dirname(value: string): string {
  const index = Math.max(value.lastIndexOf('/'), value.lastIndexOf('\\'));
  return index > 0 ? value.slice(0, index) : value;
}

export function scanEstimate(bytes?: number): string {
  if (!bytes) return 'A larger disk may take a couple of minutes';
  if (bytes <= 128 * GB) return 'Usually under a minute';
  if (bytes <= 512 * GB) return 'About 1–3 minutes';
  if (bytes <= 2 * TB) return 'A few minutes';
  return 'Several minutes';
}

export function megabytes(value: number): number {
  return value * MB;
}
