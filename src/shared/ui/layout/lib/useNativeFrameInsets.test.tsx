import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { recordInsets, resetInsetsCacheForTests } from './insetsCache'
import { type WindowFrame } from './insetsCacheFrame'
import { useNativeFrameInsets } from './useNativeFrameInsets'

const PORTRAIT_FRAME: WindowFrame = { height: 844, width: 390 }
const LANDSCAPE_FRAME: WindowFrame = { height: 390, width: 844 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }

describe('useNativeFrameInsets', () => {
  beforeEach(() => {
    resetInsetsCacheForTests()
  })

  test('returns null without a frame', async () => {
    const { result } = await renderHookWithProviders(() => useNativeFrameInsets(null))

    expect(result.current).toBeNull()
  })

  test('returns the cached slot of the frame orientation', async () => {
    const initialProps: { frame: null | WindowFrame } = { frame: null }
    const { rerender, result } = await renderHookWithProviders(
      ({ frame }: { frame: null | WindowFrame }) => useNativeFrameInsets(frame),
      { initialProps },
    )
    expect(result.current).toBeNull()

    await act(async () => {
      recordInsets(LANDSCAPE, LANDSCAPE_FRAME.width, LANDSCAPE_FRAME.height, 'native-event')
    })
    await rerender({ frame: LANDSCAPE_FRAME })

    expect(result.current).toEqual(LANDSCAPE)
  })

  test('returns null for a frame whose orientation was never visited', async () => {
    const { result } = await renderHookWithProviders(() => useNativeFrameInsets(PORTRAIT_FRAME))

    expect(result.current).toBeNull()
  })
})
