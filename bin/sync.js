// Daily Mac job: reads the birthdays in Google Calendar through Orca and sends them to the Worker.
// Settings are in ~/.config/birthday-reminder/env: SYNC_TOKEN, OWNER_NAME (their own birthday is skipped).
// With --dry-run it prints counts only and sends nothing. It never prints a name.
import { execFileSync } from 'node:child_process';
import { birthdaysFrom, birthdaysOn } from '../birthdays.js';

const ORCA = '/Applications/Orca.app/Contents/Resources/bin/orca';
const WORKER = process.env.WORKER_URL || 'https://birthday-reminder.build-iphone-widget-and-pwa.workers.dev';

function listEvents(from, to) {
  const events = [];
  let page;
  do {
    const args = ['calendar', 'list', '--from', from, '--to', to, '--json', ...(page ? ['--page', page] : [])];
    const answer = JSON.parse(execFileSync(ORCA, args, { encoding: 'utf8', timeout: 120_000, maxBuffer: 2 ** 26 }));
    if (!answer.ok) throw new Error('Orca could not read the calendar');
    events.push(...answer.result.events);
    page = answer.result.nextPageToken;
  } while (page);
  return events;
}

const day = date => date.toLocaleDateString('en-CA');
const today = new Date();
const lastDay = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate() - 1);
let leapYear = today.getFullYear();
while (new Date(leapYear, 1, 29).getMonth() !== 1) leapYear++;

// A birthday on 29 February may be absent from the next 12 months, so the next real one is read too.
const events = [...listEvents(day(today), day(lastDay)), ...listEvents(`${leapYear}-02-29`, `${leapYear}-02-29`)];
const people = birthdaysFrom(events, process.env.OWNER_NAME);

if (process.argv.includes('--dry-run')) {
  const days = process.argv.filter(arg => /^\d{4}-\d\d-\d\d$/.test(arg));
  console.log(JSON.stringify({ events: events.length, birthdays: people.length, ...Object.fromEntries(days.map(d => [d, birthdaysOn(people, d).length])) }));
} else {
  const response = await fetch(`${WORKER}/birthdays`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${process.env.SYNC_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(people),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`The Worker refused the list: status ${response.status}`);
  console.log(new Date().toISOString(), 'sent', people.length, 'birthdays');
}
