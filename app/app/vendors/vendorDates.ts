const calendarDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function vendorDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : calendarDate.format(date);
}
