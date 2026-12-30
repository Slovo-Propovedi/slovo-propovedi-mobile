import {
  decideReleaseForegroundCheck,
  RELEASE_CHECK_PERIOD_MS,
  type ReleaseForegroundCheckDecisionInput,
} from './updateReleaseCheckGate'

const NOW = 1_000_000

const CLEAR_INPUT: ReleaseForegroundCheckDecisionInput = {
  busy: false,
  dialogVisible: false,
  lastCheckAt: null,
  now: NOW,
}

const withInput = (
  patch: Partial<ReleaseForegroundCheckDecisionInput>,
): ReleaseForegroundCheckDecisionInput => ({
  ...CLEAR_INPUT,
  ...patch,
})

describe('decideReleaseForegroundCheck', () => {
  test.each([
    {
      expected: 'busy',
      input: withInput({ dialogVisible: true }),
      name: 'reports the update dialog as busy',
    },
    {
      expected: 'busy',
      input: withInput({ busy: true, dialogVisible: true }),
      name: 'prefers the update dialog over an ordinary busy state',
    },
    {
      expected: 'busy',
      input: withInput({ busy: true }),
      name: 'reports a busy update flow as busy',
    },
    {
      expected: 'run',
      input: CLEAR_INPUT,
      name: 'runs when no check has happened yet',
    },
    {
      expected: 'throttled',
      input: withInput({ lastCheckAt: NOW - RELEASE_CHECK_PERIOD_MS + 1 }),
      name: 'throttles inside the release check period',
    },
    {
      expected: 'run',
      input: withInput({ lastCheckAt: NOW - RELEASE_CHECK_PERIOD_MS }),
      name: 'runs once the release check period has elapsed',
    },
    {
      expected: 'run',
      input: withInput({ lastCheckAt: NOW - RELEASE_CHECK_PERIOD_MS * 2 }),
      name: 'runs again after a longer idle period',
    },
  ])('$name', ({ expected, input }) => {
    expect(decideReleaseForegroundCheck(input)).toBe(expected)
  })
})

test('the release check period is 24 hours', () => {
  expect(RELEASE_CHECK_PERIOD_MS).toBe(24 * 60 * 60 * 1000)
})
