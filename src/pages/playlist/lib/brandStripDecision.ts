import { COLORS } from 'shared/ui/theme'
import { isBrandColor } from './paletteColors'

/**
 * Vertical thirds of the bottom strip. Three is enough to tell a brand logo
 * (two or three thirds) from a small brand mark (one third) without paying for
 * more extraction calls.
 */
export const STRIP_SEGMENT_COUNT = 3

const normalizeColor = (color: string) => color.trim().toLowerCase()

// Two or more of the three segments: the brand color covers the majority of the
// strip area, so the artwork genuinely ends in our orange.
const isBrandMajority = (brandCount: number, segmentCount: number) =>
  brandCount >= Math.ceil(segmentCount / 2)

/**
 * Picks the most frequent non-brand segment dominant. Ties prefer the center
 * segment; when the center holds the brand mark, the first non-brand segment
 * from the left wins, so the choice is deterministic.
 * @param segmentDominants - One representative color per vertical strip segment.
 */
const mostFrequentNonBrand = (segmentDominants: string[]): string => {
  const counts = new Map<string, number>()

  for (const dominant of segmentDominants) {
    if (isBrandColor(dominant)) continue

    const key = normalizeColor(dominant)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  // Guard: callers only reach the decision when at least one brand segment
  // exists, but a fully brand strip that is not yet a majority stays brand.
  if (counts.size === 0) return COLORS.primary

  const maxCount = Math.max(...counts.values())
  const leaders = [...counts.entries()].filter(([, count]) => count === maxCount)

  if (leaders.length === 1) return leaders[0][0]

  const center = normalizeColor(segmentDominants[Math.floor(segmentDominants.length / 2)])

  return leaders.some(([color]) => color === center) ? center : leaders[0][0]
}

/**
 * Decides the strip's final dominant from its per-segment representative colors
 * (the segment dominant, or its average on Android where Palette falls back).
 *
 * The brand orange is the artwork palette only when the brand mark fills the
 * majority of the strip (or there is no artwork at all, handled upstream). A
 * small logo in one third must not win over the real artwork color around it.
 * @param segmentDominants - One representative color per vertical strip segment.
 * @returns Brand orange for a brand-majority strip, otherwise the most frequent
 * non-brand segment color.
 */
export const decideStripDominant = (segmentDominants: string[]): string => {
  if (segmentDominants.length === 0)
    throw new Error('decideStripDominant requires at least one segment')

  const brandCount = segmentDominants.filter(isBrandColor).length

  if (isBrandMajority(brandCount, segmentDominants.length)) return COLORS.primary

  return mostFrequentNonBrand(segmentDominants)
}
