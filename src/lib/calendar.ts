export const JEREMY_ICS_URL =
  'https://calendar.google.com/calendar/ical/jdkrider%40iconsrg.org/public/basic.ics';

export const CALENDAR_TZ = 'America/New_York';

export type CalendarKind = 'gathering' | 'holiday';

export type CalendarEvent = {
  id: string;
  title: string;
  kind: CalendarKind;
  allDay: boolean;
  start: string;
  end: string;
  dates: string[];
  timeLabel: string;
  dateLabel: string;
  location: string;
  description: string;
  gathering: boolean;
};

export type SiteCalendar = {
  events: CalendarEvent[];
  feedOk: boolean;
};

type RawProp = { name: string; params: Record<string, string>; value: string };

const HOLIDAY_YEARS = [2026, 2027];

export async function loadSiteCalendar(): Promise<SiteCalendar> {
  const holidays = holidayEvents(HOLIDAY_YEARS);
  try {
    const feed = await fetchJeremyEvents();
    return { events: sortEvents([...feed, ...holidays]), feedOk: true };
  } catch (err) {
    console.warn('Calendar feed could not be loaded.', err);
    return { events: sortEvents(holidays), feedOk: false };
  }
}

async function fetchJeremyEvents(): Promise<CalendarEvent[]> {
  const res = await fetch(JEREMY_ICS_URL, {
    signal: AbortSignal.timeout(15000),
    headers: { Accept: 'text/calendar, text/plain, */*' },
  });
  if (!res.ok) throw new Error('ICS fetch failed: ' + res.status);
  const text = await res.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('ICS response was not a calendar');
  return parseIcsEvents(text);
}

export function parseIcsEvents(ics: string): CalendarEvent[] {
  const lines = unfoldIcs(ics);
  const events: CalendarEvent[] = [];
  let current: RawProp[] | null = null;
  let nest = 0;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = [];
      nest = 0;
      continue;
    }
    if (!current) continue;
    if (line.startsWith('BEGIN:')) {
      nest += 1;
      continue;
    }
    if (line === 'END:VEVENT' && nest === 0) {
      const parsed = eventFromProps(current, events.length);
      if (parsed) events.push(parsed);
      current = null;
      continue;
    }
    if (line.startsWith('END:')) {
      nest = Math.max(0, nest - 1);
      continue;
    }
    if (nest > 0) continue;
    const prop = parseProp(line);
    if (prop) current.push(prop);
  }

  return events;
}

function unfoldIcs(ics: string): string[] {
  const raw = ics.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: string[] = [];
  for (const line of raw) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length) {
      lines[lines.length - 1] += line.slice(1);
    } else if (line) {
      lines.push(line);
    }
  }
  return lines;
}

function parseProp(line: string): RawProp | null {
  const colon = line.indexOf(':');
  if (colon < 1) return null;
  const left = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = left.split(';');
  const name = parts[0].toUpperCase();
  const params: Record<string, string> = {};
  for (const part of parts.slice(1)) {
    const eq = part.indexOf('=');
    if (eq > 0) params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1);
  }
  return { name, params, value };
}

function eventFromProps(props: RawProp[], index: number): CalendarEvent | null {
  const get = (name: string) => props.find((p) => p.name === name);
  const startProp = get('DTSTART');
  if (!startProp) return null;
  const endProp = get('DTEND');
  const start = parseIcsDate(startProp);
  if (!start) return null;
  const end = endProp ? parseIcsDate(endProp) : null;
  const title = unescapeIcs(get('SUMMARY')?.value || 'Untitled event');
  const description = unescapeIcs(get('DESCRIPTION')?.value || '');
  const location = unescapeIcs(get('LOCATION')?.value || '');
  const uid = get('UID')?.value || 'event-' + index;
  return decorateEvent({
    id: uid,
    title,
    kind: 'gathering',
    allDay: start.allDay,
    startMs: start.ms,
    endMs: end ? end.ms : start.allDay ? start.ms + 86400000 : start.ms,
    exclusiveEndDate: start.allDay && end?.allDay ? end.dateKey : null,
    location,
    description,
    gathering: !/interview/i.test(title),
  });
}

function parseIcsDate(prop: RawProp): { allDay: boolean; ms: number; dateKey: string } | null {
  const value = prop.value.trim();
  const dateOnly = prop.params.VALUE === 'DATE' || /^\d{8}$/.test(value);
  if (dateOnly) {
    const m = value.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!m) return null;
    const dateKey = m[1] + '-' + m[2] + '-' + m[3];
    return { allDay: true, ms: zonedLocalToUtc(+m[1], +m[2], +m[3], 0, 0, 0), dateKey };
  }
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], s = +m[6];
  let ms: number;
  if (m[7] === 'Z') {
    ms = Date.UTC(y, mo - 1, d, h, mi, s);
  } else {
    const tz = (prop.params.TZID || CALENDAR_TZ).replace(/^"|"$/g, '');
    ms = zonedLocalToUtc(y, mo, d, h, mi, s, tz);
  }
  return { allDay: false, ms, dateKey: dateKeyInZone(ms) };
}

function unescapeIcs(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function decorateEvent(input: {
  id: string;
  title: string;
  kind: CalendarKind;
  allDay: boolean;
  startMs: number;
  endMs: number;
  exclusiveEndDate: string | null;
  location: string;
  description: string;
  gathering: boolean;
}): CalendarEvent {
  const start = new Date(input.startMs).toISOString();
  const end = new Date(input.endMs).toISOString();
  const dates = input.allDay
    ? allDayDateKeys(dateKeyInZone(input.startMs), input.exclusiveEndDate)
    : timedDateKeys(input.startMs, input.endMs);
  return {
    id: input.id,
    title: input.title,
    kind: input.kind,
    allDay: input.allDay,
    start,
    end,
    dates,
    timeLabel: input.allDay ? 'All day' : formatTimeRange(input.startMs, input.endMs),
    dateLabel: formatDateLabel(dates),
    location: input.location,
    description: input.description,
    gathering: input.gathering,
  };
}

function holidayEvents(years: number[]): CalendarEvent[] {
  const items: CalendarEvent[] = [];
  for (const year of years) {
    const easter = easterSunday(year);
    const add = (month: number, day: number, title: string) => {
      const dateKey = padDate(year, month, day);
      const startMs = zonedLocalToUtc(year, month, day, 0, 0, 0);
      items.push(
        decorateEvent({
          id: 'holiday-' + dateKey + '-' + title,
          title,
          kind: 'holiday',
          allDay: true,
          startMs,
          endMs: startMs + 86400000,
          exclusiveEndDate: nextDateKey(dateKey),
          location: '',
          description: '',
          gathering: false,
        })
      );
    };
    add(1, 1, "New Year's Day");
    addNthWeekday(year, 1, 1, 3, 'Martin Luther King Jr. Day', add);
    addNthWeekday(year, 2, 1, 3, "Presidents' Day", add);
    addOffset(easter, -46, 'Ash Wednesday', add);
    addOffset(easter, -7, 'Palm Sunday', add);
    addOffset(easter, -2, 'Good Friday', add);
    add(easter.month, easter.day, 'Easter Sunday');
    addLastWeekday(year, 5, 1, 'Memorial Day', add);
    addOffset(easter, 49, 'Pentecost', add);
    add(6, 19, 'Juneteenth');
    add(7, 4, 'Independence Day');
    addNthWeekday(year, 9, 1, 1, 'Labor Day', add);
    addNthWeekday(year, 11, 4, 4, 'Thanksgiving', add);
    add(12, 24, 'Christmas Eve');
    add(12, 25, 'Christmas Day');
  }
  return items;
}

function addNthWeekday(
  year: number,
  month: number,
  weekday: number,
  n: number,
  title: string,
  add: (month: number, day: number, title: string) => void
) {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
  add(month, day, title);
}

function addLastWeekday(
  year: number,
  month: number,
  weekday: number,
  title: string,
  add: (month: number, day: number, title: string) => void
) {
  const last = new Date(Date.UTC(year, month, 0));
  const day = last.getUTCDate() - ((last.getUTCDay() - weekday + 7) % 7);
  add(month, day, title);
}

function addOffset(
  easter: { year: number; month: number; day: number },
  days: number,
  title: string,
  add: (month: number, day: number, title: string) => void
) {
  const dt = new Date(Date.UTC(easter.year, easter.month - 1, easter.day + days));
  add(dt.getUTCMonth() + 1, dt.getUTCDate(), title);
}

export function easterSunday(year: number): { year: number; month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}

function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.slice().sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

function allDayDateKeys(startKey: string, exclusiveEnd: string | null): string[] {
  const keys = [startKey];
  if (!exclusiveEnd) return keys;
  let cursor = startKey;
  while (true) {
    const next = nextDateKey(cursor);
    if (next >= exclusiveEnd) break;
    keys.push(next);
    cursor = next;
    if (keys.length > 31) break;
  }
  return keys;
}

function timedDateKeys(startMs: number, endMs: number): string[] {
  const startKey = dateKeyInZone(startMs);
  const endKey = dateKeyInZone(Math.max(startMs, endMs - 1));
  return allDayDateKeys(startKey, nextDateKey(endKey));
}

function formatTimeRange(startMs: number, endMs: number): string {
  const start = formatTime(startMs);
  const end = formatTime(endMs);
  if (!end || start === end) return start + ' ET';
  return start + ' to ' + end + ' ET';
}

function formatTime(ms: number): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: CALENDAR_TZ,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

function formatDateLabel(dates: string[]): string {
  if (!dates.length) return '';
  const first = formatLongDate(dates[0]);
  if (dates.length === 1) return first;
  return first + ' to ' + formatLongDate(dates[dates.length - 1]);
}

function formatLongDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function dateKeyInZone(ms: number, timeZone = CALENDAR_TZ): string {
  const parts = zoneParts(ms, timeZone);
  return padDate(parts.year, parts.month, parts.day);
}

function padDate(year: number, month: number, day: number): string {
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function nextDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return padDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function zoneParts(ms: number, timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(new Date(ms))) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return {
    year: +map.year,
    month: +map.month,
    day: +map.day,
    hour: +map.hour,
    minute: +map.minute,
    second: +map.second,
  };
}

function zonedLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone = CALENDAR_TZ
): number {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const shown = zoneParts(utcGuess, timeZone);
  const shownAsUtc = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute, shown.second);
  return utcGuess - (shownAsUtc - utcGuess);
}
