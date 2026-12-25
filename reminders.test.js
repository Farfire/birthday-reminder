// Every name here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { birthdaysFrom, nameFrom } from './birthdays.js';
import { markDone, runHour } from './reminders.js';

const ZONE = 'Europe/Paris';
function setUp(people) {
  const data = new Map([['people', JSON.stringify(people)]]);
  const store = { get: key => data.has(key) ? JSON.parse(data.get(key)) : undefined, put: (key, value) => data.set(key, JSON.stringify(value)) };
  const phone = { broken: false, names: [] };
  const send = async item => {
    if (phone.broken) throw new Error('status 502');
    phone.names.push(item.name);
  };
  const at = async (time, zone = ZONE) => {
    phone.names = [];
    await runHour(store, new Date(time), zone, send);
    return phone.names;
  };
  const token = name => store.get('today').items.find(i => i.name === name).token;
  return { store, phone, at, token };
}

test('reminds hourly from 8:00 to 23:00 until Done, per person', async () => {
  const { store, at, token } = setUp([{ date: '01-02', name: 'Zoe Example' }, { date: '01-02', name: 'Max Sample' }, { date: '01-03', name: 'Other Person' }]);
  const both = ['Zoe Example', 'Max Sample'];
  assert.deepEqual(await at('2027-01-02T07:00+01:00'), []);
  for (const hour of ['08', '09', '10']) assert.deepEqual(await at(`2027-01-02T${hour}:00+01:00`), both);
  markDone(store, token('Zoe Example'));
  assert.deepEqual(await at('2027-01-02T11:00+01:00'), ['Max Sample']);
  assert.deepEqual(await at('2027-01-02T23:00+01:00'), ['Max Sample']);
  assert.deepEqual(await at('2027-01-03T00:00+01:00'), []);
  assert.deepEqual(await at('2027-01-03T08:00+01:00'), ['Other Person']);
  assert.deepEqual(await at('2027-01-04T08:00+01:00'), []);
  assert.deepEqual(await at('2028-01-02T08:00+01:00'), both, 'Done resets for the next year');
});

test('a failed send is tried again, a repeated run is not sent twice', async () => {
  const { phone, at } = setUp([{ date: '01-02', name: 'Zoe Example' }]);
  phone.broken = true;
  assert.deepEqual(await at('2027-01-02T08:00+01:00'), []);
  phone.broken = false;
  assert.deepEqual(await at('2027-01-02T08:00+01:00'), ['Zoe Example'], 'the failure did not count as sent');
  assert.deepEqual(await at('2027-01-02T08:00+01:00'), []);
  assert.deepEqual(await at('2027-01-02T09:00+01:00'), ['Zoe Example']);
});

test('one failing person does not block the next', async () => {
  const { store } = setUp([{ date: '01-02', name: 'Zoe Example' }, { date: '01-02', name: 'Max Sample' }]);
  const result = await runHour(store, new Date('2027-01-02T08:00+01:00'), ZONE, async item => { if (item.name === 'Zoe Example') throw new Error('status 502'); });
  assert.deepEqual(result, { sent: 1, failed: 1, lastError: 'status 502' });
});

test('Done pressed while a notification is being sent is kept', async () => {
  const { store, at } = setUp([{ date: '01-02', name: 'Zoe Example' }]);
  await runHour(store, new Date('2027-01-02T08:00+01:00'), ZONE, async item => { markDone(store, item.token); });
  assert.deepEqual(await at('2027-01-02T09:00+01:00'), []);
});

test('follows daylight saving and another time zone', async () => {
  const { at } = setUp([{ date: '03-28', name: 'Zoe Example' }, { date: '07-01', name: 'Max Sample' }]);
  assert.deepEqual(await at('2027-03-28T05:00Z'), [], '7:00 on the day the clocks change');
  assert.deepEqual(await at('2027-03-28T06:00Z'), ['Zoe Example'], '8:00 on the day the clocks change');
  assert.deepEqual(await at('2027-07-01T11:00Z', 'America/New_York'), []);
  assert.deepEqual(await at('2027-07-01T12:00Z', 'America/New_York'), ['Max Sample']);
});

test('29 February is reminded on 28 February in other years', async () => {
  const { at } = setUp([{ date: '02-29', name: 'Zoe Example' }]);
  assert.deepEqual(await at('2027-02-28T08:00+01:00'), ['Zoe Example']);
  assert.deepEqual(await at('2028-02-28T08:00+01:00'), []);
  assert.deepEqual(await at('2028-02-29T08:00+01:00'), ['Zoe Example']);
});

test('reads names from French and English titles', () => {
  const titles = {
    'Zoé Example - Anniversaire': 'Zoé Example', 'Anniversaire Max': 'Max', 'Anniv Max': 'Max', "Anniversaire d'Ana": 'Ana', 'Anniversaire de Max': 'Max',
    "Zoe Example's birthday": 'Zoe Example', 'Birthday: Max': 'Max', 'Max - Birthday': 'Max', 'Happy birthday Max!': 'Max',
    'Anniv Max +1mois': '', 'Joyeux anniversaire !': '', 'Max & Zoe, 1-year anniversary': '', 'Dentist': '',
  };
  for (const [title, name] of Object.entries(titles)) assert.equal(nameFrom(title), name, title);
});

test('keeps yearly all-day birthdays, once per person', () => {
  const event = (title, start, more) => ({ title, start, allDay: true, recurring: true, ...more });
  assert.deepEqual(birthdaysFrom([
    event('Zoé - Anniversaire', '2027-01-02'),
    event('Anniversaire Zoe Example', '2027-01-02'),
    event('Max Sample - Anniversaire', '2027-01-02'),
    event('Joyeux anniv Zoe', '2027-01-05T10:00:00+01:00', { allDay: false }),
    event('Anniv Tim', '2027-09-09', { recurring: false }),
    event('Anniv Ana (monthly)', '2027-05-01'), event('Anniv Ana (monthly)', '2027-06-01'),
    event('Kim - Anniversaire', '2027-06-15'), event('Anniv Kim +1mois', '2027-06-15'),
    event('Lea - Anniversaire', '2027-02-28'), event('Lea - Anniversaire', '2028-02-29'),
    event('Owner Person - Anniversaire', '2027-08-08'),
  ], 'Owner Person'), [
    { date: '01-02', name: 'Zoe Example' }, { date: '01-02', name: 'Max Sample' }, { date: '02-29', name: 'Lea' }, { date: '06-15', name: 'Kim' },
  ]);
});
