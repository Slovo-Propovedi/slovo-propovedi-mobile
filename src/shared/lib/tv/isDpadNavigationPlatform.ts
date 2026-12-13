import { Platform } from 'react-native'

// Android delivers hardware-keyboard arrows as D-pad key events to the same
// native focus engine on every device, so phones and tablets with a Bluetooth
// keyboard share the TV entry flow. Web keeps its DOM keydown path, and iOS has
// neither a focus engine on phones nor a targeted TV build.
export const isDpadNavigationPlatform = (): boolean => Platform.OS === 'android'
