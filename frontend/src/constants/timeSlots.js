import sharedSlots from '../../../shared/timeSlots.json';

export const TIME_SLOTS = sharedSlots;

const IST_TIMEZONE = 'Asia/Kolkata';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getIstParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const parts = {};
  for (const p of formatter.formatToParts(date)) {
    parts[p.type] = p.value;
  }
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute
  };
}

export function getIstTodayStr() {
  return getIstParts().dateStr;
}

export function addDaysToYyyyMmDd(yyyyMmDd, days) {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getIstTomorrowStr() {
  return addDaysToYyyyMmDd(getIstTodayStr(), 1);
}

export function isSlotPastForDate(dateStr, slotStart) {
  if (!dateStr || !slotStart) return false;
  const { dateStr: todayStr, totalMinutes: nowMinutes } = getIstParts();
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;
  const [hh, mm] = slotStart.split(':').map(Number);
  return hh * 60 + mm <= nowMinutes;
}

export function areAllSlotsPastToday() {
  const todayStr = getIstTodayStr();
  return TIME_SLOTS.every((slot) => isSlotPastForDate(todayStr, slot.start));
}

export function getDefaultFollowUpDate() {
  return areAllSlotsPastToday() ? getIstTomorrowStr() : getIstTodayStr();
}

export function formatDisplayDate(yyyyMmDd) {
  if (!yyyyMmDd) return '';
  const parts = yyyyMmDd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return yyyyMmDd;
  const [y, m, d] = parts;
  return `${d} ${MONTHS_SHORT[m - 1] || ''} ${y}`;
}

export function formatIstDateTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(dt);
}

export function getSlotLabel(key) {
  const found = TIME_SLOTS.find((s) => s.key === key);
  return found ? found.label : key || '';
}
