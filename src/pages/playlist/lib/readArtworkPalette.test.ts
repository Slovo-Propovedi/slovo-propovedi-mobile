import { getColors } from 'react-native-image-colors'
import { mockConsole } from 'shared/mocks'
import { COLORS } from 'shared/ui/theme'
import { readArtworkPalette } from './readArtworkPalette'

// The native module is absent from the installed build (user-reported reload
// crash: "Cannot find native module 'ExpoImageManipulator'"). The seam rejects
// the lazy import, mirroring how a missing native module fails at import time.
jest.mock('./loadImageManipulator', () => ({
  loadImageManipulator: () =>
    Promise.reject(new Error('Cannot find native module ExpoImageManipulator')),
}))

jest.mock('react-native-image-colors', () => ({
  getColors: jest.fn(),
}))

const mockGetColors = jest.mocked(getColors)
const ARTWORK_UUID = '7e050797-10c8-4849-9dfb-103eac0472eb'
const STORED_ARTWORK_URL = `https://minio.example.com/files/${ARTWORK_UUID}.jpg`
const THUMBNAIL_URL = `https://minio.example.com/files/thumbs/${ARTWORK_UUID}.webp`

describe('readArtworkPalette without the native manipulator', () => {
  test('falls back to whole-image extraction when the module is missing', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors.mockResolvedValueOnce({
      average: '#123456',
      darkMuted: '#123456',
      darkVibrant: '#123456',
      dominant: '#123456',
      lightMuted: '#123456',
      lightVibrant: '#123456',
      muted: '#123456',
      platform: 'android',
      vibrant: '#123456',
    })

    const result = await readArtworkPalette(STORED_ARTWORK_URL)

    expect(result).toMatchObject({ dominant: '#123456' })
    expect(mockGetColors).toHaveBeenCalledWith(THUMBNAIL_URL, {
      cache: true,
      fallback: COLORS.primary,
      key: THUMBNAIL_URL,
    })
    expect(mockGetColors).not.toHaveBeenCalledWith(
      expect.stringContaining('#bottom-strip'),
      expect.anything(),
    )
    expect(warn).toHaveBeenCalled()
  })
})
