import { useTVEventHandler } from 'react-native'

// react-native-web ships no TV event emitter; there the subscription is a no-op.
// The identity is fixed per bundle, so hook order stays stable.
export const useTVKeyEvents: typeof useTVEventHandler =
  typeof useTVEventHandler === 'function' ? useTVEventHandler : () => {}
