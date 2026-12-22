import { Platform } from 'react-native'

// Web: the row renders as <div role="link" tabindex=0> (RNW maps 'link' to the
// role attribute, no <a> tag) so the inner play/pause <button> is not nested
// inside another <button> (validateDOMNesting error). Native keeps the button
// role. Same container pattern as TracksListItemBase ROW_ACCESSIBILITY_ROLE.
export const MINI_PLAYER_ROW_ROLE = Platform.OS === 'web' ? 'link' : 'button'
