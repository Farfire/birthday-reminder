import { birthdaysOn, samePerson } from './birthdays.js';

const FIRST_HOUR = 8;
const LAST_HOUR = 23;

export function localTime(time, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(time);
  const part = type => parts.find(p => p.type === type).value;
  return { day: `${part('year')}-${part('month')}-${part('day')}`, hour: Number(part('hour')) };
}

// `today` holds only the current day: { day, items: [{ token, name, done, sentHour }] }. A new day replaces it, so nothing needs resetting.
// The store is synchronous, so each read-change-write below cannot be interrupted by a tap on Done.
function change(store, token, fields) {
  const today = store.get('today');
  const item = today?.items.find(i => i.token === token);
  if (!item) return null;
  Object.assign(item, fields);
  store.put('today', today);
  return item;
}

export const find = (store, token) => store.get('today')?.items.find(i => i.token === token) || null;
export const markDone = (store, token) => change(store, token, { done: true });

// Runs every hour. `send(item)` must throw when the notification was not accepted; the next hour then tries again.
export async function runHour(store, time, timeZone, send) {
  const { day, hour } = localTime(time, timeZone);
  const before = store.get('today');
  const known = before?.day === day ? before.items : [];
  const items = birthdaysOn(store.get('people') || [], day).map(({ name }) => {
    const item = known.find(i => samePerson(i.name, name));
    return item ? { ...item, name } : { token: crypto.randomUUID(), name, done: false, sentHour: null };
  });
  store.put('today', { day, items });
  const result = { sent: 0, failed: 0 };
  if (hour < FIRST_HOUR || hour > LAST_HOUR) return result;
  for (const { token } of items) {
    const item = find(store, token);
    // Cloudflare may start the same scheduled run twice.
    if (!item || item.done || item.sentHour === hour) continue;
    try {
      await send(item);
      change(store, token, { sentHour: hour });
      result.sent++;
    } catch (error) {
      result.failed++;
      console.error('Notification not sent:', error.message);
    }
  }
  return result;
}
