import type { WeekInfo } from '../../netlify/edge-functions/lib/week.ts';
import type { Holiday } from './holidayUtils';

function stamp(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function exclusiveEnd(date: Date): string {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12, 0, 0, 0);
  return stamp(next);
}

function escapeText(value: string): string {
  return value.replace(/[\\,;]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
}

// RFC 5545 counts bytes, including the space on continuation lines.
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = '';
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

function event(uid: string, start: Date, endExclusiveStamp: string, summary: string, description: string): string {
  return [
    'BEGIN:VEVENT',
    `UID:${escapeText(uid)}@welche-kalenderwoche-ist-heute.at`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${stamp(start)}`,
    `DTEND;VALUE=DATE:${endExclusiveStamp}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'END:VEVENT',
    '',
  ].map(foldLine).join('\r\n');
}

export function buildWeekIcs(info: WeekInfo, weekStart: Date, weekEnd: Date, holidays: Holiday[]): string {
  const events = [
    event(
      `kw-${info.iso}`,
      weekStart,
      exclusiveEnd(weekEnd),
      `KW ${info.week} ${info.weekYear}`,
      info.range,
    ),
    ...holidays.map((holiday) =>
      event(
        `holiday-${stamp(holiday.date)}-${holiday.name.replace(/\s+/g, '-')}`,
        holiday.date,
        exclusiveEnd(holiday.date),
        holiday.name,
        'Gesetzlicher Feiertag',
      ),
    ),
  ];
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//welche-kalenderwoche-ist-heute.at//KW//DE\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\n${events.join('')}END:VCALENDAR\r\n`;
}

export function downloadIcs(filename: string, contents: string) {
  const blob = new Blob([contents], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
