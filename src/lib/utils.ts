export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function getGreeting(name: string): string {
  const now = new Date();
  const lagosHour = Number(
    new Intl.DateTimeFormat('en-NG', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Africa/Lagos',
    }).format(now),
  );
  const first = name.trim().split(/\s+/)[0] || 'there';
  if (lagosHour < 12) return `Good morning, ${first}.`;
  if (lagosHour < 17) return `Good afternoon, ${first}.`;
  return `Good evening, ${first}.`;
}

export function todayLagosIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Africa/Lagos',
  }).format(new Date());
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(d);
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'MS';
}

export const CONFIDENCE_LABELS: Record<string, string> = {
  unset: 'Not rated yet',
  still_confused: 'Still confused',
  need_practice: 'Need more practice',
  getting_better: 'Getting better',
  confident: 'Confident',
  mastered: 'Mastered',
};

export const OFFLINE_CACHE_KEY = 'mss_offline_notes_v1';

export function saveTopicNoteOffline(topicId: string, payload: { title: string; subject: string; notes: string[]; savedAt: string }): void {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    const cache = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    cache[topicId] = payload;
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

export function removeOfflineNote(topicId: string): void {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return;
    const cache = JSON.parse(raw) as Record<string, unknown>;
    delete cache[topicId];
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export function getOfflineNotesCache(): Record<string, { title: string; subject: string; notes: string[]; savedAt: string }> {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
