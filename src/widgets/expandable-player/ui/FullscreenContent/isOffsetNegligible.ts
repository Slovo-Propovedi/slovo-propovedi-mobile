// Row ≈ 50px art + paddings + separator — estimate for the upfront decision.
const ROW_HEIGHT_ESTIMATE_PX = 70
// Offsets up to ~3-4 rows: the correction scroll is tiny, no gate needed.
const IMMEDIATE_REVEAL_MAX_OFFSET_PX = 240

// Near-top targets need no reveal gate — and no correction scroll: the target
// is already visible at open (issue #48), so skip the tiny jump entirely.
export const isOffsetNegligible = (index: number) =>
  index * ROW_HEIGHT_ESTIMATE_PX <= IMMEDIATE_REVEAL_MAX_OFFSET_PX
