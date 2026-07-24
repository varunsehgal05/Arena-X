export const ADULT_KEYWORDS = [
  "sex",
  "sexy",
  "porn",
  "nsfw",
  "nude",
  "naked",
  "xxx",
  "onlyfans"
];

export function containsAdultContent(text: string): boolean {
  if (!text) return false;
  
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, "");
  const words = normalized.split(/\s+/);

  for (const keyword of ADULT_KEYWORDS) {
    // Check for exact word matches to avoid false positives (e.g. 'essex')
    if (words.includes(keyword)) {
      return true;
    }
  }

  return false;
}
