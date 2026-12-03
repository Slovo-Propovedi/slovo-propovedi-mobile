// Server and client both use `#rrggbb`. The client only validates manual hex
// entry; colors themselves are never computed here.
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

/**
 * Checks that a value is a full six-digit hex color with a leading `#`.
 * @param value - Candidate color string.
 */
export const isValidHexColor = (value: string): boolean => HEX_COLOR_PATTERN.test(value)

/**
 * Normalizes a valid hex color to lowercase; invalid input is returned as-is so
 * callers can keep the user's text while it is still being edited.
 * @param value - Candidate color string.
 */
export const normalizeHexColor = (value: string): string =>
  isValidHexColor(value) ? value.toLowerCase() : value
