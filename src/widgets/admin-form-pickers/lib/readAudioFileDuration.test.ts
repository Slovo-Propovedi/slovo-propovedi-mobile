import { Platform } from 'react-native'
import { readAudioFileDuration } from './readAudioFileDuration'

const mockCreateAudioPlayer = jest.fn()
const mockReportError = jest.fn()

jest.mock('expo-audio', () => ({
  createAudioPlayer: (...args: unknown[]) => mockCreateAudioPlayer(...args),
}))

jest.mock('shared/model', () => ({
  ...jest.requireActual('shared/model'),
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const BLOB_URI = 'blob:audio'
const FILE_URI = 'file:///a.m4a'

describe('readAudioFileDuration', () => {
  const originalOS = Platform.OS
  const originalDocument = (globalThis as { document?: unknown }).document

  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS })
    if (originalDocument === undefined) delete (globalThis as { document?: unknown }).document
    else
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: originalDocument,
      })
  })

  test('reads duration from web audio metadata and rounds to seconds', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })

    const listeners: Record<string, () => void> = {}
    const audio = {
      addEventListener: jest.fn((event: string, cb: () => void) => {
        listeners[event] = cb
      }),
      duration: 245.6,
      load: jest.fn(),
      preload: '',
      removeAttribute: jest.fn(),
      removeEventListener: jest.fn(),
      src: '',
    }
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElement: jest.fn(() => audio) },
    })

    const promise = readAudioFileDuration(BLOB_URI)
    listeners.loadedmetadata()

    await expect(promise).resolves.toBe(246)
    expect(audio.preload).toBe('metadata')
    expect(audio.src).toBe(BLOB_URI)
    expect(audio.load).toHaveBeenCalled()
  })

  test('returns null when web metadata loading fails', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })

    const listeners: Record<string, () => void> = {}
    const audio = {
      addEventListener: jest.fn((event: string, cb: () => void) => {
        listeners[event] = cb
      }),
      duration: Number.NaN,
      load: jest.fn(),
      preload: '',
      removeAttribute: jest.fn(),
      removeEventListener: jest.fn(),
      src: '',
    }
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElement: jest.fn(() => audio) },
    })

    const promise = readAudioFileDuration(BLOB_URI)
    listeners.error()

    await expect(promise).resolves.toBeNull()
  })

  test('reads duration from native player without playback and removes it', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })

    const remove = jest.fn()
    mockCreateAudioPlayer.mockReturnValue({ duration: 130.2, remove })

    await expect(readAudioFileDuration(FILE_URI)).resolves.toBe(130)

    expect(mockCreateAudioPlayer).toHaveBeenCalledWith({ uri: FILE_URI })
    expect(remove).toHaveBeenCalledTimes(1)
  })

  test('returns null and reports when duration cannot be read', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })

    mockCreateAudioPlayer.mockImplementation(() => {
      throw new Error('boom')
    })

    await expect(readAudioFileDuration(FILE_URI)).resolves.toBeNull()
    expect(mockReportError).toHaveBeenCalled()
  })
})
