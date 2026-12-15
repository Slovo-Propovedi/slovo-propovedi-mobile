// The TV fork's TouchableOpacity dims its whole subtree (`activeOpacity`) when
// native focus lands on it. On TV focus is already shown by our own focus ring,
// so the dimming would swallow both the label and the ring itself.
/**
 * Resolves the effective TouchableOpacity active opacity for one platform.
 * @param isTV - Whether the running platform is an Android TV build.
 * @param activeOpacity - Caller-provided press opacity, when any.
 * @returns Full opacity on TV, the caller's press opacity elsewhere.
 */
export const resolveTouchableActiveOpacity = (
  isTV: boolean,
  activeOpacity?: number,
): number | undefined => (isTV ? 1 : activeOpacity)
