import { decode } from 'jpeg-js'
import { loadSamplingBuffer, samplePreciseColor } from './eyedropper'
import { pointToImagePixel, readBufferColor } from './samplingBuffer'

jest.mock('jpeg-js', () => ({ decode: jest.fn() }))

const mockDecode = decode as jest.MockedFunction<typeof decode>
const manipulatorMock = jest.requireMock('expo-image-manipulator') as {
  __resetImageManipulatorMock: () => void
  __setSavedBase64: (value: string) => void
  __setSourceSize: (size: { height: number; width: number }) => void
}

const decoded = (width: number, height: number, data: number[]) => ({
  data: Uint8Array.from(data),
  height,
  width,
})

describe('sampling buffer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    manipulatorMock.__resetImageManipulatorMock()
    manipulatorMock.__setSavedBase64('AA==')
  })

  test('loads a downscaled buffer and keeps the source size', async () => {
    manipulatorMock.__setSourceSize({ height: 200, width: 320 })
    mockDecode.mockReturnValue(
      decoded(2, 1, [255, 0, 0, 255, 0, 0, 255, 255]) as ReturnType<typeof decode>,
    )

    const buffer = await loadSamplingBuffer('https://cdn.test/cover.jpg')

    expect(buffer.sourceWidth).toBe(320)
    expect(buffer.sourceHeight).toBe(200)
    expect(buffer.width).toBe(2)
    expect(readBufferColor(buffer, { x: 0, y: 0 })).toBe('#ff0000')
    expect(readBufferColor(buffer, { x: 1, y: 0 })).toBe('#0000ff')
  })

  test('maps a contain-fitted touch onto the source pixel', () => {
    const geometry = {
      containerHeight: 400,
      containerWidth: 400,
      imageHeight: 1,
      imageWidth: 2,
    }

    expect(pointToImagePixel(geometry, { x: 10, y: 200 })).toEqual({ x: 0, y: 0 })
    expect(pointToImagePixel(geometry, { x: 399, y: 200 })).toEqual({ x: 1, y: 0 })
    expect(pointToImagePixel(geometry, { x: 10, y: 0 })).toBeNull()
  })

  test('samples the precise color through a 1×1 crop', async () => {
    mockDecode.mockReturnValue(decoded(1, 1, [1, 2, 3, 255]) as ReturnType<typeof decode>)

    await expect(samplePreciseColor('https://cdn.test/cover.jpg', { x: 5, y: 7 })).resolves.toBe(
      '#010203',
    )
  })
})
