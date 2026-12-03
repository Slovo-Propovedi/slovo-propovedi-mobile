import { getColors } from 'react-native-image-colors'
import { COLORS } from 'shared/ui/theme'
import { cropArtworkBottomStrip } from './artworkBottomStrip'
import { readArtworkPalette } from './readArtworkPalette'

jest.mock('react-native-image-colors', () => ({
  getColors: jest.fn(),
}))

jest.mock('./artworkBottomStrip', () => ({
  cropArtworkBottomStrip: jest.fn(),
}))

const mockGetColors = jest.mocked(getColors)
const mockCrop = jest.mocked(cropArtworkBottomStrip)

const ARTWORK_URL = 'https://example.com/artwork.jpg'
const STRIP_URI = 'file://mock/artwork-bottom-strip.png'
const SEGMENT_URI = (index: number) => `file://mock/artwork-bottom-strip-seg${index}.png`
const SEGMENT_KEY = (index: number) => `${ARTWORK_URL}#bottom10#seg${index}`

const androidColors = (dominant: string, average = dominant) => ({
  average,
  darkMuted: dominant,
  darkVibrant: dominant,
  dominant,
  lightMuted: dominant,
  lightVibrant: dominant,
  muted: dominant,
  platform: 'android' as const,
  vibrant: dominant,
})

const queueCrops = (...uris: string[]) => {
  for (const uri of uris) mockCrop.mockResolvedValueOnce(uri)
}

describe('readArtworkPalette bottom-strip segments', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('returns a non-brand strip dominant without extracting segments', async () => {
    mockCrop.mockResolvedValueOnce(STRIP_URI)
    mockGetColors.mockResolvedValueOnce(androidColors('#101010'))

    await expect(readArtworkPalette(ARTWORK_URL)).resolves.toBe('#101010')
    expect(mockCrop).toHaveBeenCalledTimes(1)
    expect(mockCrop).toHaveBeenCalledWith(ARTWORK_URL)
  })

  test('splits a brand strip into thirds and keeps the non-brand majority', async () => {
    queueCrops(STRIP_URI, SEGMENT_URI(0), SEGMENT_URI(1), SEGMENT_URI(2))
    mockGetColors
      .mockResolvedValueOnce(androidColors(COLORS.primary))
      .mockResolvedValueOnce(androidColors('#101010'))
      .mockResolvedValueOnce(androidColors('#101010'))
      .mockResolvedValueOnce(androidColors(COLORS.primary))

    await expect(readArtworkPalette(ARTWORK_URL)).resolves.toBe('#101010')
    expect(mockCrop).toHaveBeenNthCalledWith(2, ARTWORK_URL, { count: 3, index: 0 })
    expect(mockCrop).toHaveBeenNthCalledWith(3, ARTWORK_URL, { count: 3, index: 1 })
    expect(mockCrop).toHaveBeenNthCalledWith(4, ARTWORK_URL, { count: 3, index: 2 })
    expect(mockGetColors).toHaveBeenNthCalledWith(2, SEGMENT_URI(0), {
      cache: true,
      fallback: COLORS.primary,
      key: SEGMENT_KEY(0),
    })
    expect(mockGetColors).toHaveBeenNthCalledWith(4, SEGMENT_URI(2), {
      cache: true,
      fallback: COLORS.primary,
      key: SEGMENT_KEY(2),
    })
  })

  test('keeps brand when the mark fills two of the three segments', async () => {
    queueCrops(STRIP_URI, SEGMENT_URI(0), SEGMENT_URI(1), SEGMENT_URI(2))
    mockGetColors
      .mockResolvedValueOnce(androidColors(COLORS.primary))
      .mockResolvedValueOnce(androidColors(COLORS.primary))
      .mockResolvedValueOnce(androidColors('#101010'))
      .mockResolvedValueOnce(androidColors(COLORS.primary))

    await expect(readArtworkPalette(ARTWORK_URL)).resolves.toBe(COLORS.primary)
  })

  test('uses the segment average when Palette falls back to brand on a dark strip', async () => {
    queueCrops(STRIP_URI, SEGMENT_URI(0), SEGMENT_URI(1), SEGMENT_URI(2))
    // Android Palette has no swatches for the near-black strip, so every slot is
    // the brand fallback; the average is the real (dark) bottom color.
    mockGetColors
      .mockResolvedValueOnce(androidColors(COLORS.primary, '#020300'))
      .mockResolvedValueOnce(androidColors(COLORS.primary, '#000100'))
      .mockResolvedValueOnce(androidColors(COLORS.primary, '#000100'))
      .mockResolvedValueOnce(androidColors(COLORS.primary, '#000000'))

    await expect(readArtworkPalette(ARTWORK_URL)).resolves.toBe('#000100')
  })

  test('falls back to whole-image extraction when a segment crop fails', async () => {
    mockGetColors
      .mockResolvedValueOnce(androidColors(COLORS.primary))
      .mockResolvedValueOnce(androidColors('#202020'))
    mockCrop
      .mockResolvedValueOnce(STRIP_URI)
      .mockRejectedValueOnce(new Error('segment decode failed'))

    await expect(readArtworkPalette(ARTWORK_URL)).resolves.toBe('#202020')
    expect(mockGetColors).toHaveBeenNthCalledWith(2, ARTWORK_URL, {
      cache: true,
      fallback: COLORS.primary,
      key: ARTWORK_URL,
    })
  })
})
