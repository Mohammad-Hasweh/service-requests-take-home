const CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const SUFFIX_LENGTH = 6;


export function generateReference(): string {
  // Get the current date and format it as YYYYMMDD
  const now = new Date();
  // Extract full year (e.g., 2026)
  const year = now.getFullYear();
  // Extract month (0-indexed, so add 1) and pad to 2 digits
  const month = String(now.getMonth() + 1).padStart(2, "0");
  // Extract day of month and pad to 2 digits
  const day = String(now.getDate()).padStart(2, "0");
  // Combine into the date portion (e.g., "20260416")
  const datePart = `${year}${month}${day}`;

  // Build a random suffix by picking characters from the charset
  let suffix = "";
  for (let i = 0; i < SUFFIX_LENGTH; i++) {
    // Pick a random index within the charset
    const randomIndex = Math.floor(Math.random() * CHARSET.length);
    // Append the character at that index to the suffix
    suffix += CHARSET[randomIndex];
  }

  // Combine prefix, date, and suffix into the final reference
  return `SR-${datePart}-${suffix}`;
}
