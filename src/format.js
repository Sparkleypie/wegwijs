const date = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const weekday = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const relative = new Intl.RelativeTimeFormat('nl-NL', { numeric: 'auto' });

const daysSince = (iso) => Math.round((new Date().setHours(12, 0, 0, 0) - new Date(iso).setHours(12, 0, 0, 0)) / 86_400_000);

export const formatDate = (iso) => date.format(new Date(iso));
export function ago(iso) {
  const days = daysSince(iso);
  if (days < 14) return relative.format(-days, 'day');
  if (days < 60) return relative.format(-Math.round(days / 7), 'week');
  return relative.format(-Math.round(days / 30.4), 'month');
}
export const today = () => weekday.format(new Date());
export const dayKey = (time = Date.now()) => new Date(time).toLocaleDateString('sv'); // 2027-01-04
export function dayName(key) {
  const days = -daysSince(`${key}T12:00`);
  return Math.abs(days) <= 2 ? relative.format(days, 'day') : weekday.format(new Date(`${key}T12:00`));
}
export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
// A title halfway a sentence: only the first letter changes, so names like SharePoint stay as they are.
export const midway = (title) => title.charAt(0).toLowerCase() + title.slice(1);

export const PHASES = [
  { id: 'dag', name: 'Je eerste dag' },
  { id: 'week', name: 'Je eerste week' },
  { id: 'maand', name: 'Je eerste maand' }
];
