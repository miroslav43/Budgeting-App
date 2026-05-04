/** Local calendar month as `YYYY-MM` (API `month` query + budget rollups). */
export function calendarMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
