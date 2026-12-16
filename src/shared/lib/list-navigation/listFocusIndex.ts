export const normalizeElementCount = (elementCount: number): number =>
  Number.isFinite(elementCount) ? Math.max(0, Math.trunc(elementCount)) : 0

// Entry may be asked for any element (a mouse click focuses an arbitrary row):
// clamp it into the list so the rove never rests outside the element space.
export const clampElementIndex = (elementIndex: number, elementCount: number): number => {
  if (!Number.isFinite(elementIndex)) return 0

  return Math.min(Math.max(Math.trunc(elementIndex), 0), elementCount - 1)
}
