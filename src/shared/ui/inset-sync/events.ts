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

/**
 * Name of the EARLY frame-only rotation event, shared with `InsetSyncView.kt`.
 *
 * The native view emits it from `onConfigurationChanged` at +0 ms — before the
 * `WindowInsets` dispatch (+43…153 ms on device) — with `{ frameWidth,
 * frameHeight, orientation }` in raw pixels and NO insets (they are not
 * dispatched yet; `NativeFramePayload` has no inset fields, which is what tells
 * the handler to record a frame only). The frame flips the store to the target
 * orientation, so `useFrameInsets` reads that orientation's already-cached
 * insets slot and the wrapper's padding commits before the first drawn frame.
 * The `onInsetsChanged` dispatch stays authoritative and reconciles the pair.
 */
export const INSET_SYNC_FRAME_EVENT_NAME = 'onFrameChanged'
