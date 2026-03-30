/**
 * Given a list of busy intervals and a working window,
 * compute available slots of a given duration (minutes).
 */

type Interval = { start: string; end: string };

export function computeFreeSlots(
  busyIntervals: Interval[],
  opts: {
    from: Date;
    to: Date;
    durationMins: number;
    workdayStartHour?: number; // default 9
    workdayEndHour?: number;   // default 18
  }
): Date[] {
  const { from, to, durationMins, workdayStartHour = 9, workdayEndHour = 18 } = opts;

  // Build busy set
  const busy = busyIntervals.map((b) => ({
    start: new Date(b.start).getTime(),
    end: new Date(b.end).getTime(),
  }));

  const slots: Date[] = [];
  const stepMs = durationMins * 60 * 1000;
  const cursor = new Date(from);

  while (cursor < to) {
    const h = cursor.getHours();
    const slotEnd = new Date(cursor.getTime() + stepMs);

    // Only within working hours
    if (h >= workdayStartHour && slotEnd.getHours() <= workdayEndHour) {
      const cMs = cursor.getTime();
      const eMs = slotEnd.getTime();

      const overlaps = busy.some((b) => cMs < b.end && eMs > b.start);
      if (!overlaps) {
        slots.push(new Date(cursor));
      }
    }

    cursor.setTime(cursor.getTime() + stepMs);
  }

  return slots;
}
