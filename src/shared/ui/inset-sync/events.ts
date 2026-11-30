/**
 * Name of the native insets device event, shared with `InsetSyncView.kt`.
 *
 * The native view emits it through `ReactContext.emitDeviceEvent`
 * (`RCTDeviceEventEmitter`) instead of an Expo view event. Both surface the
 * same `{ top, left, right, frameWidth, frameHeight }` pixel payload, but the
 * delivery channels differ: an Expo/Fabric view event rides the UI-frame event
 * beat, which waits for the main thread's Choreographer, so after a rotation it
 * can lag ~1 s while Android relayouts the window on the main thread (measured
 * on the Redmi Pad: dispatch ~+20 ms, handler ~+600–990 ms). A device event is
 * handed to the JS thread through the call invoker without the frame loop, so
 * the handler runs ~10 ms after the native dispatch — the event-first padding
 * then commits in the first frames of the new orientation.
 */
export const INSET_SYNC_EVENT_NAME = 'onInsetsChanged'
