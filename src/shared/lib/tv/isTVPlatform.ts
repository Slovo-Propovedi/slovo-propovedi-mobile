import { Platform } from 'react-native'

// react-native-web does not define Platform.isTV, so coerce to a real boolean.
export const isTVPlatform = (): boolean => Boolean(Platform.isTV)
