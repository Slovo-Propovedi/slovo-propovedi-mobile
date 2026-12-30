import { type AudioPlaylistStatus } from 'expo-audio'
import { ctx } from 'shared/lib/reatom-ctx'
import { currentAudioAtom } from '../../../model'
import { createPlaylistStatusHandler } from './playlistStatusHandler'
import { swapSourceForSeek } from './seekSourceSwapCore'

jest.mock('./playlistStatusSync', () => ({ syncPlaylistStatus: jest.fn() }))

jest.mock('../progressFlusher', () => ({
  scheduleHistoryFlush: jest.fn(),
}))

jest.mock('./SeekGuard', () => ({
  seekGuard: { arm: jest.fn(), clear: jest.fn() },
}))

jest.mock('./TrackAutoAdvanceService/TrackAutoAdvanceService', () => ({
  trackAutoAdvanceService: {
    handleQueueEnd: jest.fn().mockResolvedValue(undefined),
    handleTrackChanged: jest.fn().mockResolvedValue(undefined),
  },
}))

const AUDIO_URL = 'https://example.com/audio.mp3'
const PARTIAL_URI = 'file:///data/cache/audio.cache.mp3'

const statusWith = (overrides: Partial<AudioPlaylistStatus>): AudioPlaylistStatus =>
  ({
    currentIndex: 0,
    currentTime: 60,
    didJustFinish: false,
    duration: 120,
    id: 'playlist-1',
    isBuffering: false,
    isLoaded: true,
    loop: 'none',
    muted: false,
    playbackRate: 1,
    playing: true,
    trackCount: 1,
    volume: 1,
    ...overrides,
  }) as AudioPlaylistStatus

describe('swapSourceForSeek source-swap interruption window (#80)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    currentAudioAtom(ctx, {
      artist: 'Author',
      artwork: null,
      audioUrl: AUDIO_URL,
      id: 'sermon-1',
      title: 'Sermon',
    })
  })

  test('suppresses the swap playing:false transient and closes the window afterwards', async () => {
    const onAudioInterruption = jest.fn()
    const { handleStatus } = createPlaylistStatusHandler({ onAudioInterruption })

    handleStatus(statusWith({ playing: true }))
    onAudioInterruption.mockClear()

    const swapSource = jest.fn(async () => {
      handleStatus(statusWith({ isBuffering: true, playing: false }))
      return true
    })
    const play = jest.fn().mockResolvedValue(undefined)

    await swapSourceForSeek({ play, swapSource }, AUDIO_URL, PARTIAL_URI, 60_000, true, '[test]')

    expect(swapSource).toHaveBeenCalledTimes(1)
    expect(onAudioInterruption).not.toHaveBeenCalled()

    // Settled status closes the window: a later real pause edge is reported again.
    handleStatus(statusWith({ isBuffering: false, isLoaded: true, playing: true }))
    handleStatus(statusWith({ isBuffering: false, isLoaded: true, playing: false }))

    expect(onAudioInterruption.mock.calls).toEqual([[true]])
  })
})
