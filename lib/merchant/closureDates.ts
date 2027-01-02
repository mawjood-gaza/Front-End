/**
 * The backend's end_date is the last closed day. The UI shows the return date:
 * the first day the store is open again.
 */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const returnDateToEndDate = (returnDate: string) =>
  addDaysToIsoDate(returnDate, -1);

export const endDateToReturnDate = (endDate: string) =>
  addDaysToIsoDate(endDate.slice(0, 10), 1);
