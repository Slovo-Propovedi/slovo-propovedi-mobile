// Platform capability predicates for key-driven focus live in this folder: a
// real TV build (the hint chip and the forced wide layout) and the Android
// D-pad focus engine (phones, tablets and TVs).
export { type DpadFocusTarget } from './dpadFocusTarget'
export { isDpadNavigationPlatform } from './isDpadNavigationPlatform'
export { isNonTouchPlatform, useNonTouchPlatform } from './isNonTouchPlatform'
export { isTVPlatform } from './isTVPlatform'
export { requestNativeFocus } from './requestNativeFocus'
export { useTVKeyEvents } from './useTVKeyEvents'
export { MENU_KEY_PRIORITY, useTVMenuKey } from './useTVMenuKey'
