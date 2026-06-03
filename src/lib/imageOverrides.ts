// Utility to override event images for specific known cases
// Keeps logic centralized so we don’t sprinkle conditions across components

export const ARRIVAL_POSTER = "/lovable-uploads/176ee663-20b6-4428-9544-f8a9269c96a7.png";

function normalizeTitle(s?: string) {
  return (s || "")
    .toLowerCase()
    .replace(/–|—|-/g, " ")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const TARGET_TITLES = new Set<string>([
  normalizeTitle("The ARRIVAL So Last Minute Tour – A Party Planning Committee Special"),
  normalizeTitle("The ARRIVAL So Last Minute Tour - A Party Planning Committee Special"),
]);

export function getEventImageOverride(title?: string, current?: string): string | undefined {
  if (TARGET_TITLES.has(normalizeTitle(title))) {
    return ARRIVAL_POSTER;
  }
  return current;
}
