// libSQL's CURRENT_TIMESTAMP format is "YYYY-MM-DD HH:MM:SS" in UTC with no
// timezone marker -- normalize it to an ISO string JS parses as UTC.
export function parseDbTimestamp(timestamp: string): Date {
  return new Date(timestamp.includes('T') ? timestamp : `${timestamp.replace(' ', 'T')}Z`);
}

export function formatCreatedAt(timestamp: string): string {
  const date = parseDbTimestamp(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString();
}
