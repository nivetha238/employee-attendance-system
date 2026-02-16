import { format } from 'date-fns';

/**
 * Safely formats a date. Returns fallback for null, undefined, or invalid dates.
 * @param {string|Date|null|undefined} date - Date value from API
 * @param {string} formatStr - date-fns format string (e.g. 'MMM d, yyyy')
 * @param {string} fallback - Value to return for invalid dates
 * @returns {string}
 */
export function safeFormatDate(date, formatStr = 'MMM d, yyyy', fallback = '—') {
  if (date == null) return fallback;
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (isNaN(d.getTime())) return fallback;
  try {
    return format(d, formatStr);
  } catch {
    return fallback;
  }
}
