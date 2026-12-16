/**
 * Fake only the scheduling timers tests drive explicitly (`setTimeout`/
 * `setInterval`) and `Date` (the `debounce` package compares `Date.now()`
 * against the timer clock, so a real clock re-arms every debounce). React 19's
 * scheduler and React Native's microtask/message flushing rely on the remaining
 * clock APIs (`setImmediate`, `queueMicrotask`, `performance`, …): faking them
 * stalls render/act loops.
 */
const FAKE_TIMER_DO_NOT_FAKE = [
  'hrtime',
  'nextTick',
  'performance',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'setImmediate',
  'clearImmediate',
] as const

/** Installs fake scheduling timers for a test file; pair with `teardownFakeTimers`. */
export const setupFakeTimers = (): void => {
  jest.useFakeTimers({ doNotFake: [...FAKE_TIMER_DO_NOT_FAKE] })
}

/** Restores real timers after a `setupFakeTimers` test file. */
export const teardownFakeTimers = (): void => {
  jest.clearAllTimers()
  jest.useRealTimers()
}
