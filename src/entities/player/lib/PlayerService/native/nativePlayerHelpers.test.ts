import { ctx } from 'shared/lib/reatom-ctx'
import { type reportError } from 'shared/model/error-dialog'
import { isOnlineAtom } from 'shared/model/network'
import { isBufferingAtom } from '../../../model'
import { pauseTypeAtom, type setPauseTypeAction } from '../../../pauseType'
import { isStalledOfflineAtom } from '../../stalledOffline'
import { createAudioInterruptionHandler } from './nativePlayerHelpers'

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

const flushMicrotasks = async () => {
  await Promise.resolve()
  await Promise.resolve()
}

describe('createAudioInterruptionHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    pauseTypeAtom(ctx, null)
  })

  test('pauses with auto type on the interruption edge', () => {
    const pause = jest.fn().mockResolvedValue(undefined)
    const play = jest.fn().mockResolvedValue(undefined)
    const handler = createAudioInterruptionHandler({ pause, play })

    handler(true)

    expect(pause).toHaveBeenCalledWith('auto')
    expect(play).not.toHaveBeenCalled()
  })

  test('resumes on interruption end when pauseType is auto and stored flag set', () => {
    const pause = jest.fn().mockResolvedValue(undefined)
    const play = jest.fn().mockResolvedValue(undefined)
    const handler = createAudioInterruptionHandler({ pause, play })

    handler(true)
    pauseTypeAtom(ctx, 'auto')
    handler(false)

    expect(play).toHaveBeenCalled()
  })
})

describe('createAudioInterruptionHandler offline stall flag (Issue #109)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    pauseTypeAtom(ctx, null)
    isBufferingAtom(ctx, false)
    isOnlineAtom(ctx, true)
    isStalledOfflineAtom(ctx, false)
  })

  test('sets the flag when buffering', async () => {
    isBufferingAtom(ctx, true)
    isOnlineAtom(ctx, false)
    const handler = createAudioInterruptionHandler({ pause: jest.fn(), play: jest.fn() })

    handler(true)
    await flushMicrotasks()

    expect(ctx.get(isStalledOfflineAtom)).toBe(true)
  })

  test('does not set the flag on a manual pause (not buffering)', async () => {
    isOnlineAtom(ctx, false)
    const handler = createAudioInterruptionHandler({ pause: jest.fn(), play: jest.fn() })

    handler(true)
    await flushMicrotasks()

    expect(ctx.get(isStalledOfflineAtom)).toBe(false)
  })

  test('sets the flag when buffering while online (NetInfo lags the underrun)', async () => {
    isBufferingAtom(ctx, true)
    const handler = createAudioInterruptionHandler({ pause: jest.fn(), play: jest.fn() })

    handler(true)
    await flushMicrotasks()

    expect(ctx.get(isStalledOfflineAtom)).toBe(true)
  })
})

interface FreshInterruptionModules {
  createHandler: typeof createAudioInterruptionHandler
  ctx: typeof ctx
  pauseTypeAtom: typeof pauseTypeAtom
  reportError: jest.MockedFunction<typeof reportError>
  setPauseTypeAction: typeof setPauseTypeAction
}

const requireFresh = (modulePath: string) =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- fresh module registry per fuse test
  require(modulePath)

const loadFreshInterruptionModules = (): FreshInterruptionModules => {
  jest.resetModules()
  const helpers = requireFresh('./nativePlayerHelpers')
  const reatomCtx = requireFresh('shared/lib/reatom-ctx')
  const pauseType = requireFresh('../../../pauseType')
  const errorDialog = requireFresh('shared/model/error-dialog')

  return {
    createHandler: helpers.createAudioInterruptionHandler,
    ctx: reatomCtx.ctx,
    pauseTypeAtom: pauseType.pauseTypeAtom,
    reportError: jest.mocked(errorDialog.reportError),
    setPauseTypeAction: pauseType.setPauseTypeAction,
  }
}

describe('createAudioInterruptionHandler fuse and manual authority (#80)', () => {
  const START_TIME_MS = 1_000_000
  let modules: FreshInterruptionModules
  let nowMs: number
  let handler: (isInterrupted: boolean) => void
  let pause: jest.Mock
  let play: jest.Mock

  const flushMicrotasksNow = async () => {
    await Promise.resolve()
    await Promise.resolve()
  }

  // Realistic loop: each true edge auto-pauses (sets pauseType 'auto'), each false
  // edge sees that pauseType and auto-resumes unless the fuse tripped.
  const driveOscillationPairs = async (pairs: number) => {
    for (let index = 0; index < pairs; index += 1) {
      handler(true)
      await flushMicrotasksNow()
      handler(false)
      await flushMicrotasksNow()
    }
  }

  const FUSE_TRIP_CYCLES = 3
  const tripFuse = () => driveOscillationPairs(FUSE_TRIP_CYCLES)

  beforeEach(() => {
    modules = loadFreshInterruptionModules()
    nowMs = START_TIME_MS
    jest.spyOn(Date, 'now').mockImplementation(() => nowMs)

    modules.pauseTypeAtom(modules.ctx, null)
    modules.reportError.mockClear()
    pause = jest.fn(async (pauseType?: 'auto') => {
      await modules.setPauseTypeAction(modules.ctx, pauseType === 'auto' ? 'auto' : 'manual')
    })
    play = jest.fn().mockResolvedValue(undefined)
    handler = modules.createHandler({ pause, play })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('fuse trips on the 3rd completed pause/resume cycle within 10s and ignores further events', async () => {
    await tripFuse()

    expect(pause).toHaveBeenCalledTimes(FUSE_TRIP_CYCLES)
    expect(play).toHaveBeenCalledTimes(FUSE_TRIP_CYCLES)
    expect(modules.ctx.get(modules.pauseTypeAtom)).toBeNull()
    expect(modules.reportError).toHaveBeenCalledTimes(1)
    expect(modules.reportError.mock.calls[0].join(' ')).toContain('Предохранитель авто-resume')
    expect(modules.reportError.mock.calls[0].join(' ')).toContain('(3 за 10с)')

    await driveOscillationPairs(5)

    expect(pause).toHaveBeenCalledTimes(FUSE_TRIP_CYCLES)
    expect(play).toHaveBeenCalledTimes(FUSE_TRIP_CYCLES)
    expect(modules.ctx.get(modules.pauseTypeAtom)).toBeNull()
    expect(modules.reportError).toHaveBeenCalledTimes(1)
  })

  test('fuse resets after >=30s of quiet and processes the next edge normally', async () => {
    await tripFuse()
    const pauseCallsAtTrip = pause.mock.calls.length
    const playCallsAtTrip = play.mock.calls.length

    nowMs += 31_000

    handler(true)
    await flushMicrotasksNow()

    expect(pause).toHaveBeenCalledTimes(pauseCallsAtTrip + 1)
    expect(pause).toHaveBeenLastCalledWith('auto')

    handler(false)
    await flushMicrotasksNow()

    expect(play).toHaveBeenCalledTimes(playCallsAtTrip + 1)
    expect(modules.reportError).toHaveBeenCalledTimes(1)
  })

  test('pause-only bursts without a resume never trip the fuse', async () => {
    for (let index = 0; index < 6; index += 1) {
      handler(true)
      await flushMicrotasksNow()
    }

    expect(pause).toHaveBeenCalledTimes(6)
    expect(play).not.toHaveBeenCalled()
    expect(modules.reportError).not.toHaveBeenCalled()

    handler(false)
    await flushMicrotasksNow()

    expect(play).toHaveBeenCalledTimes(1)
    expect(modules.reportError).not.toHaveBeenCalled()
  })

  test('three pause/resume cycles spread over >10s never trip the fuse', async () => {
    for (let index = 0; index < 3; index += 1) {
      handler(true)
      await flushMicrotasksNow()
      nowMs += 6_000
      handler(false)
      await flushMicrotasksNow()
    }

    expect(pause).toHaveBeenCalledTimes(3)
    expect(play).toHaveBeenCalledTimes(3)
    expect(modules.reportError).not.toHaveBeenCalled()
    expect(modules.ctx.get(modules.pauseTypeAtom)).toBeNull()
  })

  test('manual pauseType suppresses the pause callback and does not arm auto-resume', async () => {
    modules.pauseTypeAtom(modules.ctx, 'manual')

    handler(true)
    await flushMicrotasksNow()

    expect(pause).not.toHaveBeenCalled()

    handler(false)
    await flushMicrotasksNow()

    expect(play).not.toHaveBeenCalled()
  })

  test('manual pauseType clears once playback resumes so a later system interruption still auto-pauses and auto-resumes', async () => {
    modules.pauseTypeAtom(modules.ctx, 'manual')

    handler(true)
    await flushMicrotasksNow()
    handler(false)
    await flushMicrotasksNow()

    expect(pause).not.toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
    expect(modules.ctx.get(modules.pauseTypeAtom)).toBeNull()

    handler(true)
    await flushMicrotasksNow()

    expect(pause).toHaveBeenCalledTimes(1)
    expect(pause).toHaveBeenLastCalledWith('auto')

    handler(false)
    await flushMicrotasksNow()

    expect(play).toHaveBeenCalledTimes(1)
  })
})
