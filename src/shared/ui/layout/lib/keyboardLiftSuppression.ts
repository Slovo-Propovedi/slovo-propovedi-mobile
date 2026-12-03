import { makeMutable } from 'react-native-reanimated'

/**
 * Owners that currently keep the bottom chrome UNDER the keyboard instead of
 * sliding it above: the search route and the playlist search pill can both
 * hold a claim at the same time. The effective flag is derived from the set of
 * owners, so one surface releasing its claim never clears another's.
 */
const suppressedOwners = new Set<string>()
const keyboardLiftSuppressedSv = makeMutable(false)

/** Claim owner for callers without a mounted surface (tests, one-off gates). */
const DEFAULT_OWNER = 'default'

const syncSuppressed = () => {
  keyboardLiftSuppressedSv.value = suppressedOwners.size > 0
}

/**
 * Claims or releases the keyboard lift for ONE owner. Written on the JS thread
 * by the surface that owns a typing field, read inside the lift worklets.
 * @param value - True keeps the chrome under the keyboard for this owner.
 * @param owner - Surface id; several owners can hold a claim at once.
 */
export const setKeyboardLiftSuppressed = (value: boolean, owner = DEFAULT_OWNER) => {
  if (value) suppressedOwners.add(owner)
  else suppressedOwners.delete(owner)

  syncSuppressed()
}

/**
 * Folds the suppression flag into a raw bottom inset, returning the SIGNED
 * translateY the chrome should apply (zero or negative). Worklet-safe, so the
 * lift style and the mini-player container share ONE effective value instead of
 * each interpreting the flag. Returning an explicit `0` while suppressed also
 * avoids the `-0` transform value.
 * @param inset - Raw bottom occlusion in dp.
 */
export const getEffectiveKeyboardLift = (inset: number): number => {
  'worklet'

  return keyboardLiftSuppressedSv.value ? 0 : -inset
}
