import {
  decideOtaForegroundCheck,
  OTA_FOREGROUND_CHECK_THROTTLE_MS,
  type OtaForegroundCheckDecisionInput,
  resolveOtaForegroundCheckOutcome,
} from './updateOtaForegroundCheck'

const NOW = 1_000_000

const CLEAR_INPUT: OtaForegroundCheckDecisionInput = {
  isForcedResumeCheck: false,
  isPeriodicCheck: false,
  isPlayerBusy: false,
  isReloading: false,
  isUpdateFlowBusy: false,
  lastCheckAt: null,
  now: NOW,
  trigger: 'foreground',
}

const withInput = (
  patch: Partial<OtaForegroundCheckDecisionInput>,
): OtaForegroundCheckDecisionInput => ({
  ...CLEAR_INPUT,
  ...patch,
})

describe('decideOtaForegroundCheck', () => {
  test.each([
    {
      expected: false,
      input: withInput({ isPlayerBusy: true }),
      name: 'declines while the player is playing',
    },
    {
      expected: false,
      input: withInput({ isUpdateFlowBusy: true }),
      name: 'declines while the APK update flow owns the screen',
    },
    {
      expected: false,
      input: withInput({ isReloading: true }),
      name: 'declines while an OTA reload is already in flight',
    },
    {
      expected: false,
      input: withInput({ lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1 }),
      name: 'declines inside the throttle window',
    },
    {
      expected: true,
      input: withInput({ isPeriodicCheck: true, isPlayerBusy: true }),
      name: 'allows the periodic check while the player is playing',
    },
    {
      expected: false,
      input: withInput({ isPeriodicCheck: true, isUpdateFlowBusy: true }),
      name: 'declines a periodic check while the APK update flow owns the screen',
    },
    {
      expected: false,
      input: withInput({ isPeriodicCheck: true, isReloading: true }),
      name: 'declines a periodic check while an OTA reload is already in flight',
    },
    {
      expected: false,
      input: withInput({
        isPeriodicCheck: true,
        lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1,
      }),
      name: 'declines a periodic check inside the throttle window',
    },
    {
      expected: true,
      input: withInput({ isForcedResumeCheck: true, isPlayerBusy: true }),
      name: 'allows a forced resume check while the player is playing',
    },
    {
      expected: false,
      input: withInput({ isForcedResumeCheck: true, isUpdateFlowBusy: true }),
      name: 'declines a forced resume check while the APK update flow owns the screen',
    },
    {
      expected: false,
      input: withInput({ isForcedResumeCheck: true, isReloading: true }),
      name: 'declines a forced resume check while an OTA reload is already in flight',
    },
    {
      expected: true,
      input: withInput({
        isForcedResumeCheck: true,
        lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1,
      }),
      name: 'allows a forced resume check inside the throttle window',
    },
    {
      expected: false,
      input: withInput({
        isForcedResumeCheck: true,
        lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1,
        trigger: 'background',
      }),
      name: 'does not bypass the throttle for a background check',
    },
    {
      expected: false,
      input: withInput({ isUpdateFlowBusy: true, trigger: 'background' }),
      name: 'declines a background check while the APK update flow owns the screen',
    },
    {
      expected: false,
      input: withInput({ isReloading: true, trigger: 'background' }),
      name: 'declines a background check while an OTA reload is already in flight',
    },
    {
      expected: false,
      input: withInput({
        lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1,
        trigger: 'background',
      }),
      name: 'declines a background check inside the throttle window',
    },
    {
      expected: true,
      input: withInput({ isPlayerBusy: true, trigger: 'background' }),
      name: 'checks in the background even while the player is playing',
    },
    {
      expected: true,
      input: CLEAR_INPUT,
      name: 'checks when no check has run yet',
    },
    {
      expected: true,
      input: withInput({ lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS }),
      name: 'checks once the throttle window has elapsed',
    },
    {
      expected: true,
      input: withInput({ lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS * 2 }),
      name: 'checks again after a longer idle period',
    },
  ])('$name', ({ expected, input }) => {
    expect(decideOtaForegroundCheck(input)).toBe(expected)
  })
})

describe('resolveOtaForegroundCheckOutcome', () => {
  test.each([
    {
      expected: 'busy',
      input: withInput({ isUpdateFlowBusy: true }),
      name: 'reports the APK update flow lock as busy',
    },
    {
      expected: 'busy',
      input: withInput({ isReloading: true }),
      name: 'reports an in-flight OTA reload as busy',
    },
    {
      expected: 'busy',
      input: withInput({ isPlayerBusy: true }),
      name: 'defers the foreground check to playback as busy',
    },
    {
      expected: 'throttled',
      input: withInput({ lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1 }),
      name: 'reports a check inside the throttle window as throttled',
    },
    {
      expected: 'run',
      input: withInput({ isPeriodicCheck: true, isPlayerBusy: true }),
      name: 'runs a periodic check while the player is playing',
    },
    {
      expected: 'busy',
      input: withInput({ isPeriodicCheck: true, isUpdateFlowBusy: true }),
      name: 'reports the APK update flow lock as busy for a periodic check',
    },
    {
      expected: 'busy',
      input: withInput({ isPeriodicCheck: true, isReloading: true }),
      name: 'reports an in-flight OTA reload as busy for a periodic check',
    },
    {
      expected: 'throttled',
      input: withInput({
        isPeriodicCheck: true,
        lastCheckAt: NOW - OTA_FOREGROUND_CHECK_THROTTLE_MS + 1,
      }),
      name: 'reports a periodic check inside the throttle window as throttled',
    },
    {
      expected: 'run',
      input: withInput({ isForcedResumeCheck: true, isPlayerBusy: true }),
      name: 'runs a forced resume check while the player is playing',
    },
    {
      expected: 'run',
      input: CLEAR_INPUT,
      name: 'runs when the gate is clear',
    },
  ])('$name', ({ expected, input }) => {
    expect(resolveOtaForegroundCheckOutcome(input)).toBe(expected)
  })
})
