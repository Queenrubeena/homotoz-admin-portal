/**
 * HOMOTOZ Date & Timestamp Utilities
 * Safely parses and formats standard Date objects, ISO strings, timestamps, 
 * and Firebase Firestore Timestamp objects ({ seconds, nanoseconds } or .toDate()).
 */

/**
 * Robustly parses any date-like value including Firestore Timestamps into a JavaScript Date object.
 */
export function parseAnyDate(val: any): Date | null {
  if (val === null || val === undefined || val === '') {
    return null;
  }
  if (typeof val === 'object') {
    if (typeof val.toDate === 'function') {
      try {
        const d = val.toDate();
        return isNaN(d.getTime()) ? null : d;
      } catch {
        return null;
      }
    }
    if (typeof val.seconds === 'number') {
      try {
        const millis = val.seconds * 1000 + (typeof val.nanoseconds === 'number' ? Math.floor(val.nanoseconds / 1000000) : 0);
        const d = new Date(millis);
        return isNaN(d.getTime()) ? null : d;
      } catch {
        return null;
      }
    }
    if (val instanceof Date) {
      return isNaN(val.getTime()) ? null : val;
    }
  }
  if (typeof val === 'number') {
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    // Safely parse numeric epoch strings (e.g. "1789814421183")
    if (/^\d{10,14}$/.test(trimmed)) {
      const numDate = new Date(Number(trimmed));
      if (!isNaN(numDate.getTime())) return numDate;
    }
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

/**
 * Formats any date-like input to a readable date string (e.g. "21 Aug 2026").
 * Always returns a clean string, never an object.
 */
export function formatAnyDate(val: any, fallback: string = '—'): string {
  if (val === null || val === undefined || val === '') return fallback;
  const d = parseAnyDate(val);
  if (d) {
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

/**
 * Formats any date-like input to a readable date & time string (e.g. "21 Aug 2026, 04:15 PM").
 * Always returns a clean string, never an object.
 */
export function formatAnyDateTime(val: any, fallback: string = '—'): string {
  if (val === null || val === undefined || val === '') return fallback;
  const d = parseAnyDate(val);
  if (d) {
    const dateStr = d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const timeStr = d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${dateStr}, ${timeStr}`;
  }
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

/**
 * Formats any date-like input to a time string (e.g. "04:15 PM").
 * Always returns a clean string, never an object.
 */
export function formatAnyTime(val: any, fallback: string = '—'): string {
  if (val === null || val === undefined || val === '') return fallback;
  const d = parseAnyDate(val);
  if (d) {
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

/**
 * Formats any date-like input to a relative time string (e.g. "Just now", "5m ago", "2h ago", "Yesterday", "21 Aug").
 */
export function formatRelativeTime(val: any, fallback: string = 'Never'): string {
  if (val === null || val === undefined || val === '') return fallback;
  const d = parseAnyDate(val);
  if (!d) {
    return typeof val === 'string' && val.trim() ? val.trim() : fallback;
  }
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 0) return 'Just now';
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

/**
 * Recursively walks any Firestore document or data structure and converts
 * all Firestore Timestamps ({ seconds, nanoseconds } or objects with .toDate())
 * into ISO date strings. Ensures safe React rendering everywhere.
 */
export function sanitizeFirestoreTimestamps<T>(data: any): T {
  if (data === null || data === undefined) {
    return data;
  }
  // Firestore Timestamp with .toDate() method
  if (typeof data.toDate === 'function') {
    try {
      const d = data.toDate();
      return (isNaN(d.getTime()) ? '' : d.toISOString()) as any;
    } catch {
      return '' as any;
    }
  }
  // Firestore Timestamp shape { seconds, nanoseconds }
  if (typeof data === 'object' && typeof data.seconds === 'number') {
    try {
      const millis = data.seconds * 1000 + (typeof data.nanoseconds === 'number' ? Math.floor(data.nanoseconds / 1000000) : 0);
      const d = new Date(millis);
      return (isNaN(d.getTime()) ? '' : d.toISOString()) as any;
    } catch {
      return '' as any;
    }
  }
  if (data instanceof Date) {
    return (isNaN(data.getTime()) ? '' : data.toISOString()) as any;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeFirestoreTimestamps(item)) as any;
  }
  if (typeof data === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      cleaned[key] = sanitizeFirestoreTimestamps(value);
    }
    return cleaned as T;
  }
  return data;
}
