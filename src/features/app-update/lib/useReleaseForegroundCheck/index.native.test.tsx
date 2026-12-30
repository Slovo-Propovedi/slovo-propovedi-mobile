import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import {
  checkForUpdateAction,
  updateDialogVisibleAtom,
  type UpdateState,
  updateStateAtom,
} from 'shared/model'
import { useReleaseForegroundCheck } from './index.native'

jest.mock('shared/model', () => {
  const actual = jest.requireActual('shared/model')
  return {
    ...actual,
    checkForUpdateAction: jest.fn(async () => undefined),
  }
})

jest.useFakeTimers()

const PERIOD_MS = 24 * 60 * 60 * 1000

const mockCheckForUpdateAction = jest.mocked(checkForUpdateAction)

let appStateHandler: (state: AppStateStatus) => void = () => {}

interface MountOptions {
  dialogVisible?: boolean
  updateState?: UpdateState
}

const mount = async (options: MountOptions = {}) => {
  jest.clearAllMocks()
  const ctx = createCtx()
  updateStateAtom(ctx, options.updateState ?? 'idle')
  updateDialogVisibleAtom(ctx, options.dialogVisible ?? false)

  return renderHookWithProviders(() => useReleaseForegroundCheck(), { ctx })
}

const setAppState = async (state: AppStateStatus): Promise<void> => {
  await act(async () => {
    appStateHandler(state)
  })
}

const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

describe('useReleaseForegroundCheck', () => {
  beforeEach(() => {
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    AppState.currentState = 'active'
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
      appStateHandler = handler as (state: AppStateStatus) => void
      return { remove: jest.fn() }
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('does not check immediately on mount', async () => {
    await mount()
    await advance(PERIOD_MS - 1)

    expect(mockCheckForUpdateAction).not.toHaveBeenCalled()
  })

  test('runs the release check when the 24h timer fires', async () => {
    await mount()
    await advance(PERIOD_MS)

    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('skips a busy update flow without consuming the throttle window', async () => {
    const { ctx } = await mount()
    await act(async () => {
      updateStateAtom(ctx, 'downloading')
    })
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).not.toHaveBeenCalled()

    await act(async () => {
      updateStateAtom(ctx, 'idle')
    })
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('skips a visible update dialog without consuming the throttle window', async () => {
    const { ctx } = await mount()
    await act(async () => {
      updateDialogVisibleAtom(ctx, true)
    })
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).not.toHaveBeenCalled()

    await act(async () => {
      updateDialogVisibleAtom(ctx, false)
    })
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('throttles a second fire within the period after a successful check', async () => {
    await mount()
    const firstFireAt = new Date('2026-01-02T00:00:00Z').getTime()
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(firstFireAt)

    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)

    nowSpy.mockReturnValue(firstFireAt + PERIOD_MS - 1)
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('clears the timer when the app leaves the foreground', async () => {
    await mount()
    await setAppState('background')

    await advance(PERIOD_MS * 2)

    expect(mockCheckForUpdateAction).not.toHaveBeenCalled()
  })

  test('runs the release check immediately when returning to the foreground without a prior check', async () => {
    await mount()
    await setAppState('background')
    await setAppState('active')

    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('runs the release check immediately when returning after the period elapsed in the background', async () => {
    await mount()
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)

    await setAppState('background')
    await advance(PERIOD_MS * 2)
    await setAppState('active')

    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(2)
  })

  test('throttles the foreground resume check within the period', async () => {
    await mount()
    await advance(PERIOD_MS)
    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)

    await setAppState('background')
    await setAppState('active')
    await advance(1000)

    expect(mockCheckForUpdateAction).toHaveBeenCalledTimes(1)
  })

  test('clears the timer on unmount', async () => {
    const { unmount } = await mount()

    await unmount()
    await advance(PERIOD_MS * 2)

    expect(mockCheckForUpdateAction).not.toHaveBeenCalled()
  })
})
