// Reading birthdays out of calendar events. Runs on the Mac; samePerson and birthdaysOn also run in the Worker.

const WORD = /(?:['’]s\s+)?(?:\b(?:joyeux|happy)\s+)?\b(?:anniversaire|anniv|birthday|bday)\b(?:\s+(?:de|of)\s|\s+d['’])?/i;

// "Anniv Max +1mois" marks a month after the birthday, not a birthday.
const OFFSET = /\+\s*\d+\s*(?:mois|months?)/i;

export function nameFrom(title) {
  if (!WORD.test(title) || OFFSET.test(title)) return '';
  return title.replace(WORD, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–—:!,.]+|[\s\-–—:!,.]+$/g, '');
}

const words = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

// "Alex" and "Alex Martin" on the same day are one person entered twice.
export function samePerson(a, b) {
  const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length);
  return short.length > 0 && short.every(word => long.includes(word));
}

// Events are { title, start, allDay, recurring }. Returns [{ date: 'MM-DD', name }], one per person.
export function birthdaysFrom(events, ownerName = '') {
  const found = events
    .filter(event => event.allDay && event.recurring)
    .map(event => ({ title: event.title, date: event.start.slice(5, 10), name: nameFrom(event.title) }))
    .filter(({ name }) => words(name).length && !(ownerName && samePerson(name, ownerName)));
  // A title on several dates repeats monthly or weekly. 28 and 29 February can be one birthday in two different years.
  const dates = title => new Set(found.filter(b => b.title === title).map(b => (b.date === '02-29' ? '02-28' : b.date)));
  const people = [];
  // 29 February first, so that it wins over its own 28 February stand-in; longest name first, so that it is the one kept.
  const order = (a, b) => (b.date === '02-29') - (a.date === '02-29') || b.name.length - a.name.length;
  for (const { title, date, name } of found.filter(b => dates(b.title).size === 1).sort(order)) {
    const twice = people.some(p => samePerson(p.name, name) && (p.date === date || (p.date === '02-29' && date === '02-28')));
    if (!twice) people.push({ date, name });
  }
  return people.sort((a, b) => a.date.localeCompare(b.date));
}

// day is 'YYYY-MM-DD'.
export function birthdaysOn(people, day) {
  const year = Number(day.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const date = day.slice(5);
  return people.filter(p => p.date === date || (!leap && date === '02-28' && p.date === '02-29'));
}
