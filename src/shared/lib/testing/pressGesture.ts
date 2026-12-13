import { fireEvent } from '@testing-library/react-native'

type PressableNode = Parameters<typeof fireEvent>[0]

// react-native-tvos exposes `onPressIn`/`onPressOut` host props backed by TV
// handlers, so a prop-level `fireEvent('pressIn'|'pressOut')` skips the
// Pressability state machine (and throws on TouchableOpacity reading
// `event.dispatchConfig`). Driving responder events replays the gesture the
// device runs: grant activates the press, terminate cancels it through
// `onPressOut` without ever firing `onPress`.
const pressGesturePayload = () => ({
  currentTarget: { measure: jest.fn() },
  dispatchConfig: { registrationName: 'onResponderGrant' },
  nativeEvent: {
    changedTouches: [],
    pageX: 0,
    pageY: 0,
    timestamp: Date.now(),
    touches: [],
  },
  persist: jest.fn(),
})

export const pressGestureGrant = (node: PressableNode) =>
  fireEvent(node, 'responderGrant', pressGesturePayload())

export const pressGestureRelease = (node: PressableNode) =>
  fireEvent(node, 'responderRelease', pressGesturePayload())

export const pressGestureTerminate = (node: PressableNode) =>
  fireEvent(node, 'responderTerminate', pressGesturePayload())
