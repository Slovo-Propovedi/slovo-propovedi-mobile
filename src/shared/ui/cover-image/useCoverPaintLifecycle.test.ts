import { act, renderHook } from '@testing-library/react-native'
import { useCoverPaintLifecycle } from './useCoverPaintLifecycle'

const SOURCE = 'https://example.com/image.jpg'

const renderLifecycle = async (
  params: Partial<Parameters<typeof useCoverPaintLifecycle>[0]> = {},
) =>
  renderHook(() =>
    useCoverPaintLifecycle({
      eager: false,
      isNear: true,
      onLoaded: jest.fn(),
      source: SOURCE,
      ...params,
    }),
  )

describe('useCoverPaintLifecycle', () => {
  test('shows the placeholder on the first render', async () => {
    const { result } = await renderLifecycle()

    expect(result.current.isPlaceholderVisible).toBe(true)
  })

  test('a load releases the slot but does not paint; display paints', async () => {
    const onLoaded = jest.fn()
    const { result } = await renderLifecycle({ eager: true, onLoaded })

    await act(async () => result.current.handleLoad())
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(result.current.isPlaceholderVisible).toBe(true)

    await act(async () => result.current.handleDisplay())
    expect(result.current.isPlaceholderVisible).toBe(false)
  })

  test('does not show a lazy cover placeholder far from the viewport', async () => {
    const { result } = await renderLifecycle({ isNear: false })

    expect(result.current.isPlaceholderVisible).toBe(false)
  })
})
