import { Platform } from 'react-native'

// Web: link semantics (Vimium hints, Enter activates, Space scrolls). Native: button role.
export const ROW_ACCESSIBILITY_ROLE = Platform.OS === 'web' ? 'link' : 'button'
