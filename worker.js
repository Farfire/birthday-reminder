import { DurableObject } from 'cloudflare:workers';
import { find, markDone, runHour } from './reminders.js';
import { endedPage, reminderPage } from './page.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// One object holds the birthdays and today's reminders. Its key-value storage is synchronous and consistent.
export class BirthdayBook extends DurableObject {
  get store() { return this.ctx.storage.kv; }

  async run(time) {
    const result = await runHour(this.store, time, this.env.TIME_ZONE, item => this.send(item));
    this.store.put('lastRun', { at: new Date(time).toISOString(), ...result });
  }
  async send({ name, token }) {
    const response = await this.env.NOTIFICATIONS.fetch('https://phone-notifications/send', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.env.SEND_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: 'birthday-reminder',
        title: `Wish ${name} a happy birthday`,
        body: 'Tap here, then press Done to stop the hourly reminders.',
        url: `${this.env.PUBLIC_URL}/done/${token}`,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
  }
  find(token) { return find(this.store, token); }
  markDone(token) { return markDone(this.store, token); }
  replacePeople(people) {
    this.store.put('people', people);
    this.store.put('syncedAt', new Date().toISOString());
  }
  status() {
    const today = this.store.get('today');
    return { birthdays: (this.store.get('people') || []).length, syncedAt: this.store.get('syncedAt'), lastRun: this.store.get('lastRun'), today };
  }
}

function hasToken(request, env) {
  const encode = text => new TextEncoder().encode(text);
  const [given, expected] = [encode(request.headers.get('authorization') || ''), encode(`Bearer ${env.SYNC_TOKEN}`)];
  return Boolean(env.SYNC_TOKEN) && given.length === expected.length && crypto.subtle.timingSafeEqual(given, expected);
}

// An empty list is refused, so a bad read of the calendar cannot wipe the birthdays.
const validPeople = people => Array.isArray(people) && people.length > 0 && people.length <= 2000 && people.every(p =>
  /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(p?.date) && typeof p.name === 'string' && p.name.trim() && p.name.length <= 200);

export default {
  async scheduled(controller, env) {
    await env.BOOK.getByName('main').run(controller.scheduledTime);
  },

  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const book = env.BOOK.getByName('main');

    // Called by the daily Mac job only.
    if (path === '/birthdays') {
      if (!hasToken(request, env)) return json({ error: 'Token required' }, 401);
      if (request.method === 'GET') return json(await book.status());
      if (request.method !== 'PUT') return json({ error: 'Use GET or PUT' }, 405);
      const people = await request.json().catch(() => null);
      if (!validPeople(people)) return json({ error: 'Invalid list' }, 400);
      await book.replacePeople(people.map(({ date, name }) => ({ date, name })));
      return json({ ok: true, birthdays: people.length });
    }

    const token = path.match(/^\/done\/([0-9a-f-]{36})$/)?.[1];
    if (!token) return new Response('Not found', { status: 404 });
    // Only the button (POST) marks someone done: phones and chat apps open links on their own to preview them.
    if (request.method === 'POST') {
      return await book.markDone(token) ? new Response(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } }) : endedPage();
    }
    const item = await book.find(token);
    return item ? reminderPage(item) : endedPage();
  },
};
