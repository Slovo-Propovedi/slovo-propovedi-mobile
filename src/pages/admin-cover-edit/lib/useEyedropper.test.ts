import { act } from '@testing-library/react-native'
import { decode } from 'jpeg-js'
import { renderHookWithProviders } from 'shared/mocks'
import { reportError } from 'shared/model/error-dialog'
import { pointToImagePixel } from './samplingBuffer'
import { useEyedropper } from './useEyedropper'

jest.mock('jpeg-js', () => ({ decode: jest.fn() }))
jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

const mockDecode = decode as jest.MockedFunction<typeof decode>
const manipulatorMock = jest.requireMock('expo-image-manipulator') as {
  __resetImageManipulatorMock: () => void
  __setLoadError: (error: Error) => void
  ImageManipulator: { manipulate: jest.Mock }
}
const mockReportError = reportError as jest.MockedFunction<typeof reportError>

const URI_A = 'https://cdn.test/a.jpg'
const URI_B = 'https://cdn.test/b.jpg'

const decoded = (data: number[]) => ({
  data: Uint8Array.from(data),
  height: 1,
  width: 1,
})

const renderEyedropper = (uri: null | string) =>
  renderHookWithProviders(
    ({ currentUri }: { currentUri: null | string }) => useEyedropper(currentUri),
    { initialProps: { currentUri: uri } },
  )

describe('useEyedropper', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    manipulatorMock.__resetImageManipulatorMock()
  })

  test('drops the buffer when the image changes and reloads for the new uri', async () => {
    mockDecode
      .mockReturnValueOnce(decoded([255, 0, 0, 255]) as ReturnType<typeof decode>)
      .mockReturnValueOnce(decoded([0, 0, 255, 255]) as ReturnType<typeof decode>)

    const { rerender, result } = await renderEyedropper(URI_A)

    await act(async () => {
      await result.current.prepare()
    })
    expect(result.current.buffer).not.toBeNull()

    await act(async () => {
      rerender({ currentUri: URI_B })
    })
    expect(result.current.buffer).toBeNull()

    await act(async () => {
      await result.current.prepare()
    })
    expect(result.current.buffer).not.toBeNull()
    expect(manipulatorMock.ImageManipulator.manipulate).toHaveBeenCalledTimes(2)
  })

  test('reuses the cached buffer for the same uri', async () => {
    mockDecode.mockReturnValue(decoded([1, 2, 3, 255]) as ReturnType<typeof decode>)

    const { rerender, result } = await renderEyedropper(URI_A)

    await act(async () => {
      await result.current.prepare()
    })
    await act(async () => {
      rerender({ currentUri: URI_A })
    })
    await act(async () => {
      await result.current.prepare()
    })

    expect(manipulatorMock.ImageManipulator.manipulate).toHaveBeenCalledTimes(1)
  })

  test('surfaces a prepare failure and leaves the buffer empty', async () => {
    manipulatorMock.__setLoadError(new Error('decode failed'))

    const { result } = await renderEyedropper(URI_A)

    await act(async () => {
      await result.current.prepare()
    })

    expect(result.current.buffer).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(mockReportError).toHaveBeenCalledTimes(1)
  })

  test('samples a precise color for the current uri', async () => {
    mockDecode.mockReturnValue(decoded([1, 2, 3, 255]) as ReturnType<typeof decode>)

    const { result } = await renderEyedropper(URI_A)

    await act(async () => {
      await expect(result.current.sample({ x: 5, y: 7 })).resolves.toBe('#010203')
    })
  })

  test('ignores a touch on the letterbox padding', () => {
    const geometry = {
      containerHeight: 400,
      containerWidth: 400,
      imageHeight: 1,
      imageWidth: 2,
    }

    expect(pointToImagePixel(geometry, { x: 10, y: 0 })).toBeNull()
  })
})
