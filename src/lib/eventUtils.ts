import { parse, isAfter, isToday } from 'date-fns';

/**
 * Parses event date string and returns a Date object
 * Handles various date formats used in events
 */
export function parseEventDate(dateString: string): Date {
  try {
    // Try parsing common event date formats
    const formats = [
      'EEE, MMM d, yyyy',     // "Fri, Feb 14, 2025"
      'EEE d MMM yyyy',       // "Fri 14 Feb 2025"
      'MMM d, yyyy',          // "Feb 14, 2025"
      'yyyy-MM-dd',           // "2025-02-14"
    ];

    for (const format of formats) {
      try {
        const parsed = parse(dateString, format, new Date());
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      } catch {
        continue;
      }
    }

    // Fallback: try native Date parsing
    const fallback = new Date(dateString);
    if (!isNaN(fallback.getTime())) {
      return fallback;
    }

    // If all parsing fails, return a future date to avoid filtering out
    console.warn(`Failed to parse event date: ${dateString}`);
    return new Date('2025-12-31');
  } catch (error) {
    console.warn(`Error parsing event date: ${dateString}`, error);
    return new Date('2025-12-31');
  }
}

/**
 * Checks if an event is upcoming (today or in the future)
 */
export function isEventUpcoming(event: { date: string }): boolean {
  const eventDate = parseEventDate(event.date);
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Start of today
  
  return isAfter(eventDate, today) || isToday(eventDate);
}

/**
 * Filters out past events, keeping only upcoming events
 */
export function filterUpcomingEvents<T extends { date: string }>(events: T[]): T[] {
  return events.filter(isEventUpcoming);
}

/**
 * Filters for past events only
 */
export function filterPastEvents<T extends { date: string }>(events: T[]): T[] {
  return events.filter(event => !isEventUpcoming(event));
}