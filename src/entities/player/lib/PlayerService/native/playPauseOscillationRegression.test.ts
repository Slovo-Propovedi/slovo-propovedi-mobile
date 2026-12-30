import { type AudioPlaylistStatus } from 'expo-audio'
import { ctx } from 'shared/lib/reatom-ctx'
import { currentAudioAtom, isBufferingAtom } from '../../../model'
import { pauseTypeAtom, setPauseTypeAction } from '../../../pauseType'
import { createPlayerServiceCallbacks } from './playerServiceCallbacks'
import { createPlaylistStatusHandler } from './playlistStatusHandler'
import { resumeWithSourceSwap } from './resumeWithSourceSwap'

const mockGetCachedUri = jest.fn<Promise<null | string>, [string]>()
const mockReportError = jest.fn()

const mockEngineState = {
  isBuffering: false,
  isLoaded: true,
  playing: true,
  sourceUri: 'https://example.com/sermon.mp3',
}

jest.mock('entities/offline-cache/@x/player', () => ({
  audioCacheService: {
    getCachedUri: (url: string) => mockGetCachedUri(url),
  },
  PART_SUFFIX: '.cache.mp3',
}))

jest.mock('./PlaylistEngine', () => ({
  playlistEngine: {
    getCurrentIndex: () => 0,
    getStatus: () => ({
      autoAdvanceCount: null,
      didJustFinish: false,
      durationMs: 120_000,
      isBuffering: mockEngineState.isBuffering,
      isLoaded: mockEngineState.isLoaded,
      isPlaying: mockEngineState.playing,
      playbackRate: 1,
      positionMs: 60_000,
      volume: 1,
    }),
    getTrackAt: () => null,
  },
}))

jest.mock('./playlistStatusSync', () => ({ syncPlaylistStatus: jest.fn() }))

jest.mock('./TrackAutoAdvanceService/TrackAutoAdvanceService', () => ({
  trackAutoAdvanceService: {
    handleQueueEnd: jest.fn().mockResolvedValue(undefined),
    handleTrackChanged: jest.fn().mockResolvedValue(undefined),
  },
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const AUDIO_URL = 'https://example.com/sermon.mp3'
const CACHED_URI = 'file:///data/cache/sermon.mp3'

const AUDIO_DATA = {
  artist: 'Author',
  artwork: null,
  audioUrl: AUDIO_URL,
  id: 'sermon-1',
  title: 'Sermon',
}

const statusFromEngine = (): AudioPlaylistStatus =>
  ({
    currentIndex: 0,
    currentTime: 60,
    didJustFinish: false,
    duration: 120,
    id: 'playlist-1',
    isBuffering: mockEngineState.isBuffering,
    isLoaded: mockEngineState.isLoaded,
    loop: 'none',
    muted: false,
    playbackRate: 1,
    playing: mockEngineState.playing,
    trackCount: 1,
    volume: 1,
  }) as AudioPlaylistStatus

const flushMicrotasks = async () => {
  await Promise.resolve()
  await Promise.resolve()
}

describe('#80 native play/pause oscillation regression', () => {
  const statusQueue: AudioPlaylistStatus[] = []
  let handleStatus: (status: AudioPlaylistStatus) => void
  let pause: jest.Mock
  let resumeAfterPause: jest.Mock
  let sourcePlay: jest.Mock
  let swapSource: jest.Mock

  const emitEngine = (partial: Partial<typeof mockEngineState>) => {
    Object.assign(mockEngineState, partial)
    statusQueue.push(statusFromEngine())
  }

  const pump = async (steps: number) => {
    for (let step = 0; step < steps; step += 1) {
      const next = statusQueue.shift()
      if (next) handleStatus(next)
      await flushMicrotasks()
    }
  }

  beforeEach(() => {
    // Close any source-swap window left open by an earlier test before resetting spies.
    createPlaylistStatusHandler({ onAudioInterruption: jest.fn() }).handleStatus(statusFromEngine())
    jest.clearAllMocks()
    statusQueue.length = 0
    Object.assign(mockEngineState, {
      isBuffering: false,
      isLoaded: true,
      playing: true,
      sourceUri: AUDIO_URL,
    })
    currentAudioAtom(ctx, AUDIO_DATA)
    isBufferingAtom(ctx, false)
    pauseTypeAtom(ctx, null)
    mockGetCachedUri.mockResolvedValue(CACHED_URI)

    pause = jest.fn(async (type?: 'auto') => {
      await setPauseTypeAction(ctx, type === 'auto' ? 'auto' : 'manual')
      emitEngine({ isBuffering: false, playing: false })
    })
    swapSource = jest.fn(async (resolvedUrl: string) => {
      mockEngineState.sourceUri = resolvedUrl
      // Native insert + remove + seekTo emits playing:false transients before play().
      emitEngine({ isBuffering: true, playing: false })
      emitEngine({ isBuffering: false, playing: false })
      return true
    })
    sourcePlay = jest.fn(async () => {
      emitEngine({ isBuffering: false, playing: true })
    })

    const sourceSwapPlayer = {
      getCurrentSourceUri: () => mockEngineState.sourceUri,
      play: sourcePlay,
      swapSource,
    }

    resumeAfterPause = jest.fn(async (url: string) => resumeWithSourceSwap(sourceSwapPlayer, url))

    const callbacks = createPlayerServiceCallbacks({
      pause,
      play: jest.fn(async () => {
        emitEngine({ isBuffering: false, playing: true })
      }),
      resumeAfterPause,
    })

    handleStatus = createPlaylistStatusHandler({
      onAudioInterruption: callbacks.onAudioInterruption,
    }).handleStatus
  })

  test('live engine already playing on resume → at most one resume, no swap/play/pause storm', async () => {
    emitEngine({ playing: true })
    await pump(4)

    // Long background / native transient playing→false edge arms auto-pause ('auto').
    emitEngine({ playing: false })
    await pump(8)

    expect(pause).toHaveBeenCalledTimes(1)
    expect(pause).toHaveBeenLastCalledWith('auto')
    expect(ctx.get(pauseTypeAtom)).toBe('auto')

    // Headset / Android Auto AUDIOFOCUS_GAIN already started native playback.
    emitEngine({ playing: true })
    await pump(80)

    expect(resumeAfterPause.mock.calls.length).toBeLessThanOrEqual(1)
    expect(swapSource).not.toHaveBeenCalled()
    expect(sourcePlay).not.toHaveBeenCalled()
    expect(pause).toHaveBeenCalledTimes(1)
    expect(mockReportError).not.toHaveBeenCalled()

    const settledCalls = pause.mock.calls.length + resumeAfterPause.mock.calls.length
    await pump(40)

    expect(pause.mock.calls.length + resumeAfterPause.mock.calls.length).toBe(settledCalls)
  })

  test('source swap transients during resume do not re-arm auto-pause or loop play', async () => {
    emitEngine({ playing: true })
    await pump(4)
    emitEngine({ playing: false })
    await pump(8)
    pause.mockClear()

    // Queued status says playing:true, but live engine already flipped back to
    // false (native transient): resume takes the source-swap path.
    emitEngine({ playing: true })
    mockEngineState.playing = false
    await pump(80)

    expect(resumeAfterPause).toHaveBeenCalledTimes(1)
    expect(swapSource).toHaveBeenCalledTimes(1)
    expect(sourcePlay).toHaveBeenCalledTimes(1)
    expect(pause).not.toHaveBeenCalled()
    expect(mockReportError).not.toHaveBeenCalled()
    expect(mockEngineState.playing).toBe(true)
  })

  test('manual pause keeps pauseType manual across duplicate false edges and never auto-resumes', async () => {
    emitEngine({ playing: true })
    await pump(4)

    // Manual user pause: PlayerService.pause() contract sets 'manual' before engine pause.
    await setPauseTypeAction(ctx, 'manual')
    emitEngine({ playing: false })
    await pump(8)

    pause.mockClear()

    for (let index = 0; index < 10; index += 1) {
      emitEngine({ playing: false })
      await pump(3)
    }

    expect(ctx.get(pauseTypeAtom)).toBe('manual')
    expect(pause).not.toHaveBeenCalled()

    // Even a native playing:true flicker while manually paused must not trigger auto-resume.
    emitEngine({ playing: true })
    await pump(8)

    expect(resumeAfterPause).not.toHaveBeenCalled()
  })
})
