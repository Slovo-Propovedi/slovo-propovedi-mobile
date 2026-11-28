import { type EdgeInsets } from './insetsCachePersistence'

const INSET_EDGES = ['bottom', 'left', 'right', 'top'] as const

/**
 * Same-inset tolerance in dp. The native event carries float64 dp from the px
 * division while react-native-safe-area-context re-delivers the same physical
 * inset rounded through float32, landing ~7e-7 dp away — far below one pixel
 * (≈0.38 dp here), so a strict comparison would apply a pixel-identical repeat.
 */
const INSET_DEDUPE_EPSILON_DP = 1e-3

/**
 * Two deliveries carry the same values when all four edges match within the
 * float-noise tolerance.
 * @param first - The last distinct delivery seen.
 * @param second - Delivery to compare against it.
 */
export const areSameInsets = (first: EdgeInsets, second: EdgeInsets): boolean =>
  INSET_EDGES.every(edge => Math.abs(first[edge] - second[edge]) <= INSET_DEDUPE_EPSILON_DP)
