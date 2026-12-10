import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  historyAtom,
  markHistoryCompletedAction,
  sermonProgressAtom,
} from 'entities/listening-history/@x/player'
import { audioCacheService, sermonCachingEnabledAtom } from 'entities/offline-cache/@x/player'
import { type PlaylistData } from 'entities/playlist/@x/player'
import { CURRENT_SOUND_DURATION } from 'shared/config'
import { ctx } from 'shared/lib/reatom-ctx'
import { isOnlineAtom } from 'shared/model/network'
import {
  currentAudioAtom,
  currentPlaylistAtom,
  durationAtom,
  RepeatMode,
  repeatModeAtom,
  setCurrentAudioAction,
  setDurationAction,
  setIsBufferingAction,
  setIsPlayingAction,
} from '../../../model'
import { isStalledOfflineAtom, setIsStalledOfflineAction } from '../../stalledOffline'
import { startBackgroundCaching } from '../BackgroundCachingService'
import { playerService } from '../index.web'
import { flushProgress, scheduleHistoryFlush } from '../progressFlusher'
import { audioStubs, removeGlobalAudioStub, setupWebPlayerTest } from './testHelpers'

jest.mock('shared/lib/reatom-ctx', () => ({ ctx: { get: jest.fn() } }))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

jest.mock('shared/model/network', () => ({ isOnlineAtom: jest.fn() }))

jest.mock('entities/offline-cache/@x/player', () => ({
  ...jest.requireActual('entities/offline-cache/@x/player'),
  audioCacheService: { isCached: jest.fn() },
}))

jest.mock('entities/listening-history/@x/player', () => ({
  getResumePosition: jest.fn(() => 0),
  historyAtom: jest.fn(),
  markHistoryCompletedAction: jest.fn().mockResolvedValue(undefined),
  recordSermonSwitchAction: jest.fn().mockResolvedValue(undefined),
  sermonProgressAtom: jest.fn(),
}))

jest.mock('../../playbackProgress', () => ({
  savePlaybackProgress: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('../BackgroundCachingService', () => ({
  startBackgroundCaching: jest.fn(),
}))

jest.mock('../../../model', () => ({
  currentAudioAtom: jest.fn(),
  currentPlaylistAtom: jest.fn(),
  durationAtom: jest.fn(),
  positionAtom: jest.fn(),
  RepeatMode: { Off: 'off', Queue: 'queue', Track: 'track' },
  repeatModeAtom: jest.fn(),
  setCurrentAudioAction: jest.fn(),
  setDurationAction: jest.fn(),
  setIsBufferingAction: jest.fn(),
  setIsPlayingAction: jest.fn(),
  setPositionAction: jest.fn(),
}))

jest.mock('../../../playback-rate', () => ({ setPlaybackRateAction: jest.fn() }))

jest.mock('../../stalledOffline', () => ({
  isStalledOfflineAtom: jest.fn(),
  setIsStalledOfflineAction: jest.fn(),
}))

jest.mock('../progressFlusher', () => ({
  flushProgress: jest.fn(),
  scheduleHistoryFlush: jest.fn(),
}))

const AUDIO_URL = 'https://example.com/audio.mp3'
const LOADED_METADATA_EVENT = 'loadedmetadata'
const PAUSE_EVENT = 'pause'
const PLAY_EVENT = 'play'
const PLAYING_EVENT = 'playing'
const AUDIO_EVENT_TYPES = [
  'loadedmetadata',
  'durationchange',
  'play',
  'pause',
  'timeupdate',
  'ended',
  'error',
  'waiting',
  'playing',
] as const

const FIRST_AUDIO_URL = 'https://example.com/first.mp3'
const SECOND_AUDIO_URL = 'https://example.com/second.mp3'
const STALE_AUDIO_URL = 'https://example.com/stale.mp3'

const errorNamed = (name: string): Error => Object.assign(new Error(name), { name })

const queuePlaylist: PlaylistData = {
  artwork: 'playlist.jpg',
  id: 'playlist-1',
  sermons: [
    { artist: 'A', artwork: 'a.jpg', audioUrl: FIRST_AUDIO_URL, id: 'sermon-1', title: 'One' },
    { artist: 'B', artwork: 'b.jpg', audioUrl: SECOND_AUDIO_URL, id: 'sermon-2', title: 'Two' },
  ],
  title: 'Queue Playlist',
}

const mockSermonContext = () => {
  ;(ctx.get as jest.Mock).mockImplementation(atom => {
    if (atom === currentAudioAtom) return { id: 'sermon-1' }
    if (atom === durationAtom) return 100000
    return undefined
  })
}

const mockQueueContext = (currentIndex: number, repeatMode: RepeatMode = RepeatMode.Queue) => {
  ;(ctx.get as jest.Mock).mockImplementation(atom => {
    if (atom === currentAudioAtom) return queuePlaylist.sermons[currentIndex]
    if (atom === currentPlaylistAtom) return queuePlaylist
    if (atom === repeatModeAtom) return repeatMode
    if (atom === isOnlineAtom) return true
    if (atom === historyAtom) return []
    if (atom === sermonProgressAtom) return {}
    if (atom === durationAtom) return 100000
    return undefined
  })
}

const mockOnlineStatus = (online: boolean) => {
  ;(ctx.get as jest.Mock).mockImplementation(atom => {
    if (atom === isOnlineAtom) return online
    // Caching keeps its real default (enabled) unless a test turns it off.
    if (atom === sermonCachingEnabledAtom) return true
    return undefined
  })
}

const mockSermonCachingEnabled = (enabled: boolean) => {
  ;(ctx.get as jest.Mock).mockImplementation(atom => {
    if (atom === isOnlineAtom) return true
    if (atom === sermonCachingEnabledAtom) return enabled
    return undefined
  })
}

const mockStalledOffline = (stalled: boolean) => {
  ;(ctx.get as jest.Mock).mockImplementation(atom => {
    if (atom === isStalledOfflineAtom) return stalled
    return undefined
  })
}

const flushAutoCache = () =>
  new Promise<void>(resolve => {
    setImmediate(resolve)
  })

beforeEach(async () => {
  jest.mocked(audioCacheService.isCached).mockResolvedValue(false)
  await setupWebPlayerTest(playerService)
  ;(ctx.get as jest.Mock).mockReset()
})

afterEach(() => {
  jest.restoreAllMocks()
  removeGlobalAudioStub()
})

describe('WebPlayerService volume', () => {
  test('applyVolume clamps and applies to the loaded element', async () => {
    await playerService.loadAudio(AUDIO_URL)

    playerService.applyVolume(0.3)

    expect(audioStubs[0].element.volume).toBe(0.3)

    playerService.applyVolume(7)

    expect(audioStubs[0].element.volume).toBe(1)
    expect(playerService.getVolume()).toBe(1)
  })

  test('loadAudio re-applies the stored volume to the fresh element', async () => {
    playerService.applyVolume(0.5)

    await playerService.loadAudio(AUDIO_URL)

    expect(audioStubs[0].element.volume).toBe(0.5)
  })

  test('setVolume resolves and applies like applyVolume', async () => {
    await playerService.loadAudio(AUDIO_URL)

    await playerService.setVolume(0.25)

    expect(audioStubs[0].element.volume).toBe(0.25)
  })

  test('volume survives unload as a preference', async () => {
    await playerService.loadAudio(AUDIO_URL)
    playerService.applyVolume(0.4)

    await playerService.unload()
    await playerService.loadAudio(AUDIO_URL)

    expect(audioStubs[1].element.volume).toBe(0.4)
  })
})

describe('WebPlayerService element preload', () => {
  test('loadAudio creates the element with metadata-only preload', async () => {
    await playerService.loadAudio(AUDIO_URL)

    expect(audioStubs[0].element.preload).toBe('metadata')
  })

  test('replaceAudio creates the element with metadata-only preload', async () => {
    await playerService.replaceAudio(AUDIO_URL)

    expect(audioStubs[0].element.preload).toBe('metadata')
  })
})

describe('WebPlayerService play rejection', () => {
  test('a rejected play() clears buffering so the spinner returns to idle', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    await playerService.loadAudio(AUDIO_URL)
    jest.mocked(setIsBufferingAction).mockClear()
    audioStubs[0].play.mockRejectedValue(errorNamed('NotAllowedError'))

    await playerService.play()
    await flushAutoCache()

    expect(setIsBufferingAction).toHaveBeenCalledWith(expect.anything(), false)
  })

  test('an aborted play() leaves buffering to the superseding load', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    await playerService.loadAudio(AUDIO_URL)
    jest.mocked(setIsBufferingAction).mockClear()
    audioStubs[0].play.mockRejectedValue(errorNamed('AbortError'))

    await playerService.play()
    await flushAutoCache()

    expect(setIsBufferingAction).not.toHaveBeenCalled()
  })

  test('a resolved play() leaves buffering to the media events', async () => {
    await playerService.loadAudio(AUDIO_URL)
    jest.mocked(setIsBufferingAction).mockClear()

    await playerService.play()
    await flushAutoCache()

    expect(setIsBufferingAction).not.toHaveBeenCalled()
  })
})

describe('WebPlayerService getStatus', () => {
  test('projects duration/isPlaying/position from the web player state', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = 120
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].element.currentTime = 30
    audioStubs[0].fireEvent('timeupdate')
    audioStubs[0].fireEvent(PLAY_EVENT)

    expect(playerService.getStatus()).toEqual({
      duration: 120000,
      isPlaying: true,
      position: 30000,
    })
  })
})

describe('WebPlayerService pause flush', () => {
  test('pause event from a replaced element does not flush progress', async () => {
    mockSermonContext()

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAY_EVENT)
    await playerService.loadAudio(AUDIO_URL)

    audioStubs[0].fireEvent(PAUSE_EVENT)

    expect(flushProgress).not.toHaveBeenCalled()
    AUDIO_EVENT_TYPES.forEach(type => {
      expect(audioStubs[0].element.removeEventListener).toHaveBeenCalledWith(
        type,
        expect.any(Function),
      )
    })
  })

  test('pause event while state says not playing does not flush', async () => {
    mockSermonContext()

    await playerService.loadAudio(AUDIO_URL)

    audioStubs[0].fireEvent(PAUSE_EVENT)

    expect(flushProgress).not.toHaveBeenCalled()
  })

  test('external pause event while playing flushes with the element currentTime', async () => {
    mockSermonContext()

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.currentTime = 42
    audioStubs[0].fireEvent(PLAY_EVENT)

    audioStubs[0].fireEvent(PAUSE_EVENT)

    expect(flushProgress).toHaveBeenCalledWith(42000)
  })
})

describe('WebPlayerService stop and unload flush', () => {
  test('stop() flushes the pre-stop position before pause/reset', async () => {
    mockSermonContext()

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.currentTime = 42

    await playerService.stop()

    expect(flushProgress).toHaveBeenCalledWith(42000)
    expect(audioStubs[0].pause).toHaveBeenCalled()
    expect(audioStubs[0].element.currentTime).toBe(0)
  })

  test('unload() flushes the position before tearing down', async () => {
    mockSermonContext()

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.currentTime = 12

    await playerService.unload()

    expect(flushProgress).toHaveBeenCalledWith(12000)
    expect(audioStubs[0].pause).toHaveBeenCalled()
  })
})

describe('WebPlayerService seekTo', () => {
  test('clamps negative positions to 0 and schedules a history flush', async () => {
    await playerService.loadAudio(AUDIO_URL)

    await playerService.seekTo(-5000)

    expect(audioStubs[0].element.currentTime).toBe(0)
    expect(scheduleHistoryFlush).toHaveBeenCalledWith(0)
  })

  test('applies positive positions and schedules a history flush', async () => {
    await playerService.loadAudio(AUDIO_URL)

    await playerService.seekTo(60000)

    expect(audioStubs[0].element.currentTime).toBe(60)
    expect(scheduleHistoryFlush).toHaveBeenCalledWith(60000)
  })
})

describe('WebPlayerService flushProgressAtCurrentTime guards', () => {
  test('no-ops without an audio instance', async () => {
    mockSermonContext()

    await playerService.pause()

    expect(flushProgress).not.toHaveBeenCalled()
  })

  test('delegates the current position to flushProgress (sermon guard lives downstream)', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.currentTime = 42

    await playerService.pause()

    expect(flushProgress).toHaveBeenCalledWith(42000)
  })
})

describe('WebPlayerService duration bridge', () => {
  test('loadedmetadata writes the element duration into the shared duration atom', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = 123.456

    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)

    expect(setDurationAction).toHaveBeenCalledWith(expect.anything(), 123456)
  })

  test('durationchange also writes the duration into the shared atom', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = 90

    audioStubs[0].fireEvent('durationchange')

    expect(setDurationAction).toHaveBeenCalledWith(expect.anything(), 90000)
  })

  test('invalid duration is not written into the shared atom', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = NaN

    const mockedSetDuration = jest.mocked(setDurationAction)
    mockedSetDuration.mockClear()

    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)

    expect(mockedSetDuration).not.toHaveBeenCalled()
  })

  test('replaceAudio resets the duration atom to 0 before the new metadata arrives', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = 123.456
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)

    const mockedSetDuration = jest.mocked(setDurationAction)
    mockedSetDuration.mockClear()

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[1].element.duration = 90
    audioStubs[1].fireEvent(LOADED_METADATA_EVENT)

    expect(mockedSetDuration.mock.calls[0][1]).toBe(0)
    expect(mockedSetDuration.mock.calls[1][1]).toBe(90000)
    expect(mockedSetDuration.mock.invocationCallOrder[0]).toBeLessThan(
      mockedSetDuration.mock.invocationCallOrder[1],
    )
  })

  test('loadedmetadata persists the duration to AsyncStorage', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.duration = 60

    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(CURRENT_SOUND_DURATION, '60000')
  })
})

describe('WebPlayerService background caching on actual playback', () => {
  beforeEach(() => {
    // `jest.clearAllMocks()` does not reset the `ctx.get` implementation
    // installed by `mockOnlineStatus` — reset it here so stale implementations
    // cannot leak if this describe block is reordered before other blocks.
    ;(ctx.get as jest.Mock).mockReset()
  })

  test('creating the track element does NOT start background caching', async () => {
    mockOnlineStatus(true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.loadAudio(AUDIO_URL)
    await flushAutoCache()

    expect(startBackgroundCaching).not.toHaveBeenCalled()
  })

  test('the first playing event caches an uncached online track', async () => {
    mockOnlineStatus(true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()

    expect(startBackgroundCaching).toHaveBeenCalledWith(AUDIO_URL)
  })

  test('cached track does NOT trigger startBackgroundCaching on playing', async () => {
    mockOnlineStatus(true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(true)

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()

    expect(startBackgroundCaching).not.toHaveBeenCalled()
  })

  test('uncached track while offline does NOT trigger startBackgroundCaching on playing', async () => {
    mockOnlineStatus(false)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()

    expect(startBackgroundCaching).not.toHaveBeenCalled()
  })

  test('replaceAudio caches only after its element starts playing', async () => {
    mockOnlineStatus(true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.replaceAudio(AUDIO_URL)
    await flushAutoCache()
    expect(startBackgroundCaching).not.toHaveBeenCalled()

    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()
    expect(startBackgroundCaching).toHaveBeenCalledWith(AUDIO_URL)
  })

  test('repeated playing events on one element start caching only once', async () => {
    mockOnlineStatus(true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()

    expect(startBackgroundCaching).toHaveBeenCalledTimes(1)
  })

  test('caching off neither probes the cache nor triggers startBackgroundCaching (Issue #77)', async () => {
    mockSermonCachingEnabled(false)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAYING_EVENT)
    await flushAutoCache()

    expect(audioCacheService.isCached).not.toHaveBeenCalled()
    expect(startBackgroundCaching).not.toHaveBeenCalled()
  })
})

describe('WebPlayerService resumeAfterPause', () => {
  test('plays without rebuilding when the live element already serves the url', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.src = AUDIO_URL
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.resumeAfterPause(AUDIO_URL)

    expect(replaceSpy).not.toHaveBeenCalled()
    expect(playSpy).toHaveBeenCalled()
  })

  test('rebuilds the element at the saved position on a source mismatch', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].element.src = STALE_AUDIO_URL
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].element.currentTime = 42
    audioStubs[0].fireEvent('timeupdate')
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.resumeAfterPause(AUDIO_URL)

    expect(replaceSpy).toHaveBeenCalledWith(AUDIO_URL, 42000)
    expect(playSpy).toHaveBeenCalled()
  })
})

describe('WebPlayerService recoverStreamAfterReconnect', () => {
  test('null URL does nothing', async () => {
    await playerService.loadAudio(AUDIO_URL)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect('')

    expect(replaceSpy).not.toHaveBeenCalled()
    expect(playSpy).not.toHaveBeenCalled()
  })

  test('healthy playing stream does nothing', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].fireEvent(PLAY_EVENT)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).not.toHaveBeenCalled()
    expect(playSpy).not.toHaveBeenCalled()
  })

  test('paused stream swaps source without resuming', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].element.currentTime = 42
    audioStubs[0].fireEvent('timeupdate')
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).toHaveBeenCalledWith(AUDIO_URL, 42000)
    expect(playSpy).not.toHaveBeenCalled()
  })

  test('stalled stream swaps source and resumes', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].element.currentTime = 12
    audioStubs[0].fireEvent('timeupdate')
    audioStubs[0].fireEvent(PLAY_EVENT)
    audioStubs[0].fireEvent('waiting')
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).toHaveBeenCalledWith(AUDIO_URL, 12000)
    expect(playSpy).toHaveBeenCalled()
  })

  test('offline-stalled stream (flag set, isPlaying false) swaps source and resumes', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].element.currentTime = 12
    audioStubs[0].fireEvent('timeupdate')
    mockStalledOffline(true)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).toHaveBeenCalledWith(AUDIO_URL, 12000)
    expect(playSpy).toHaveBeenCalled()
  })

  test('offline-stalled heal clears the flag after capture', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    mockStalledOffline(true)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).toHaveBeenCalled()
    expect(playSpy).toHaveBeenCalled()
    expect(setIsStalledOfflineAction).toHaveBeenCalledWith(expect.anything(), false)
    // The flag must already be cleared at the moment replaceAudio is invoked —
    // a regression moving the clear after replaceAudio would fail this pin.
    expect(jest.mocked(setIsStalledOfflineAction).mock.invocationCallOrder[0]).toBeLessThan(
      replaceSpy.mock.invocationCallOrder[0],
    )
  })

  test('no audio instance returns early', async () => {
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const playSpy = jest.spyOn(playerService, 'play').mockResolvedValue(undefined)

    await playerService.recoverStreamAfterReconnect(AUDIO_URL)

    expect(replaceSpy).not.toHaveBeenCalled()
    expect(playSpy).not.toHaveBeenCalled()
  })
})

describe('WebPlayerService element error/waiting/playing events', () => {
  test('dispatching error sets state isPlaying=false', async () => {
    mockOnlineStatus(true)
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAY_EVENT)
    audioStubs[0].fireEvent('error')

    expect(setIsPlayingAction).toHaveBeenCalledWith(expect.anything(), false)
  })

  test('dispatching error while buffering sets the stall flag even when online', async () => {
    mockOnlineStatus(true)
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].fireEvent(PLAY_EVENT)
    audioStubs[0].fireEvent('waiting')
    audioStubs[0].fireEvent('error')

    expect(setIsStalledOfflineAction).toHaveBeenCalledWith(expect.anything(), true)
  })

  test('dispatching error without buffering does not set the stall flag', async () => {
    mockOnlineStatus(false)
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].fireEvent(PLAY_EVENT)
    audioStubs[0].fireEvent('error')

    expect(setIsStalledOfflineAction).not.toHaveBeenCalled()
  })

  test('dispatching waiting sets isBuffering=true', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].fireEvent('waiting')

    expect(setIsBufferingAction).toHaveBeenCalledWith(expect.anything(), true)
  })

  test('dispatching playing clears isBuffering and the stall flag', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(LOADED_METADATA_EVENT)
    audioStubs[0].fireEvent('waiting')
    audioStubs[0].fireEvent('playing')

    expect(setIsBufferingAction).toHaveBeenCalledWith(expect.anything(), false)
    expect(setIsStalledOfflineAction).toHaveBeenCalledWith(expect.anything(), false)
  })

  test('events from a stale (detached) element do not mutate state', async () => {
    await playerService.loadAudio(AUDIO_URL)
    audioStubs[0].fireEvent(PLAY_EVENT)
    await playerService.loadAudio(AUDIO_URL)

    const mockedSetIsPlaying = jest.mocked(setIsPlayingAction)
    const mockedSetIsBuffering = jest.mocked(setIsBufferingAction)
    const mockedSetIsStalledOffline = jest.mocked(setIsStalledOfflineAction)
    mockedSetIsPlaying.mockClear()
    mockedSetIsBuffering.mockClear()
    mockedSetIsStalledOffline.mockClear()

    audioStubs[0].fireEvent('error')
    audioStubs[0].fireEvent('waiting')
    audioStubs[0].fireEvent('playing')

    expect(mockedSetIsPlaying).not.toHaveBeenCalled()
    expect(mockedSetIsBuffering).not.toHaveBeenCalled()
    expect(mockedSetIsStalledOffline).not.toHaveBeenCalled()
  })
})

describe('WebPlayerService resume-seek reassert wiring', () => {
  test('the first playing edge re-applies the position installed by loadAudio', async () => {
    await playerService.loadAudio(AUDIO_URL, 120000)
    audioStubs[0].element.currentTime = 0

    audioStubs[0].fireEvent('playing')

    expect(audioStubs[0].element.currentTime).toBe(120)
  })

  test('loadAudio installs a fresh one-shot closure per element', async () => {
    await playerService.loadAudio(AUDIO_URL, 120000)
    audioStubs[0].fireEvent('playing')

    await playerService.loadAudio(AUDIO_URL, 60000)
    audioStubs[1].element.currentTime = 0
    audioStubs[1].fireEvent('playing')

    expect(audioStubs[0].element.currentTime).toBe(120)
    expect(audioStubs[1].element.currentTime).toBe(60)
  })

  test('stop() disarms the pending one-shot so replay does not seek back', async () => {
    await playerService.loadAudio(AUDIO_URL, 120000)

    await playerService.stop()
    audioStubs[0].fireEvent('playing')

    expect(audioStubs[0].element.currentTime).toBe(0)
  })
})

describe('WebPlayerService track auto-advance', () => {
  test('a natural end advances to the next track in repeat-queue mode', async () => {
    mockQueueContext(0)
    await playerService.loadAudio(FIRST_AUDIO_URL)
    await playerService.loadAudio(FIRST_AUDIO_URL)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)

    audioStubs[1].fireEvent('ended')
    await flushAutoCache()

    expect(replaceSpy).toHaveBeenCalledWith(SECOND_AUDIO_URL, 0)
    expect(setCurrentAudioAction).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: 'sermon-2' }),
    )
  })

  test('a natural end mid-queue advances in repeat-off mode', async () => {
    mockQueueContext(0, RepeatMode.Off)
    await playerService.loadAudio(FIRST_AUDIO_URL)
    await playerService.loadAudio(FIRST_AUDIO_URL)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)

    audioStubs[1].fireEvent('ended')
    await flushAutoCache()

    expect(replaceSpy).toHaveBeenCalledWith(SECOND_AUDIO_URL, 0)
    expect(setCurrentAudioAction).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: 'sermon-2' }),
    )
  })

  test('a natural end on the last track completes and pauses in repeat-off mode', async () => {
    mockQueueContext(1, RepeatMode.Off)
    await playerService.loadAudio(SECOND_AUDIO_URL)
    await playerService.loadAudio(SECOND_AUDIO_URL)
    const replaceSpy = jest.spyOn(playerService, 'replaceAudio').mockResolvedValue(null)
    const pauseSpy = jest.spyOn(playerService, 'pause').mockResolvedValue(undefined)

    audioStubs[1].fireEvent('ended')
    await flushAutoCache()

    expect(markHistoryCompletedAction).toHaveBeenCalledWith(
      expect.anything(),
      'sermon-2',
      expect.any(Number),
      expect.objectContaining({ id: 'sermon-2' }),
      queuePlaylist,
    )
    expect(pauseSpy).toHaveBeenCalled()
    expect(replaceSpy).not.toHaveBeenCalled()
  })
})
