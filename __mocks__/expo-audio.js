// `expo-audio`'s native module is missing under jest, so importing the package
// throws (`ExpoAudio.ts` reads `.prototype` of an undefined native binding).
// Suites without a local `jest.mock('expo-audio')` get these benign stubs;
// local mocks still override them.
jest.mock('expo-audio', () => {
  const createPlayer = () => ({
    duration: 0,
    pause: jest.fn(),
    play: jest.fn(),
    remove: jest.fn(),
    seekTo: jest.fn(),
  })

  const createStatus = () => ({
    didJustFinish: false,
    duration: 0,
    isBuffering: false,
    isLoaded: false,
    playing: false,
    position: 0,
  })

  const createPlaylist = () => ({
    add: jest.fn(),
    clear: jest.fn(),
    currentIndex: -1,
    remove: jest.fn(),
    setLoopMode: jest.fn(),
  })

  return {
    __esModule: true,
    createAudioPlayer: jest.fn(createPlayer),
    createAudioPlaylist: jest.fn(createPlaylist),
    setAudioModeAsync: jest.fn(async () => {}),
    useAudioPlayer: jest.fn(createPlayer),
    useAudioPlayerStatus: jest.fn(createStatus),
  }
})
