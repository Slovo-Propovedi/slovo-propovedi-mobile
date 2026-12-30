import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { playlistEngine } from './PlaylistEngine'

const SOURCE = 'https://example.com/audio.mp3'
const TRACK: AudioPlayerData = {
  artist: 'Author',
  artwork: 'https://example.com/art.jpg',
  audioUrl: SOURCE,
  id: 'sermon-1',
  title: 'Sermon 1',
}

const mockCreateAudioPlaylist = jest.fn()

jest.mock('expo-audio', () => ({
  createAudioPlaylist: (...args: unknown[]) => mockCreateAudioPlaylist(...args),
}))

jest.mock('entities/offline-cache/@x/player', () => ({ PART_SUFFIX: '.cache.mp3' }))
jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))
jest.mock('./LockScreenControls', () => ({ lockScreenControls: { clear: jest.fn() } }))
jest.mock('./awaitPlaylistLoaded', () => ({
  awaitPlaylistLoaded: jest.fn().mockResolvedValue(true),
}))
jest.mock('./playlistEngineListeners', () => ({
  attachPlaylistListeners: jest.fn(() => ({ status: null, track: null })),
}))
jest.mock('./partialDuration', () => ({ applyPartialDuration: jest.fn() }))

const createPlaylistStub = () => ({
  addListener: jest.fn(() => ({ remove: jest.fn() })),
  currentIndex: 0,
  currentTime: 0,
  destroy: jest.fn(),
  disarmResume: jest.fn(),
  duration: 120,
  isLoaded: true,
  skipTo: jest.fn(),
})

describe('PlaylistEngine disarmResume', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    playlistEngine.setCallbacks({ onStatus: jest.fn(), onTrackChanged: jest.fn() })
  })

  test('calls the native disarm on the live playlist', async () => {
    const playlist = createPlaylistStub()
    mockCreateAudioPlaylist.mockReturnValue(playlist)
    await playlistEngine.buildQueue([TRACK], [SOURCE], 0, 'none')

    playlistEngine.disarmResume()

    expect(playlist.disarmResume).toHaveBeenCalledTimes(1)
  })

  test('is a no-op without a live playlist', async () => {
    playlistEngine.destroy()

    expect(() => playlistEngine.disarmResume()).not.toThrow()
  })
})
