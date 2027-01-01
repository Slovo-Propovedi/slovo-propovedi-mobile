import { act, renderHook } from '@testing-library/react-native'
import { useMenuScrollState } from './useMenuScrollState'

const layoutEvent = (height: number) =>
  ({
    nativeEvent: { layout: { height, width: 160, x: 0, y: 0 } },
  }) as never

const scrollEvent = ({
  contentHeight,
  layoutHeight,
  y,
}: {
  contentHeight?: number
  layoutHeight?: number
  y: number
}) =>
  ({
    nativeEvent: {
      ...(contentHeight === undefined
        ? {}
        : { contentSize: { height: contentHeight, width: 160 } }),
      contentOffset: { x: 0, y },
      ...(layoutHeight === undefined
        ? {}
        : { layoutMeasurement: { height: layoutHeight, width: 160 } }),
    },
  }) as never

describe('useMenuScrollState', () => {
  test('starts non-scrollable at rest', async () => {
    const { result } = await renderHook(() => useMenuScrollState())

    expect(result.current.scrollable).toBe(false)
    expect(result.current.scrollMax.value).toBe(0)
    expect(result.current.scrollY.value).toBe(0)
  })

  test('tracks overflow from the scroll layout and content size', async () => {
    const { result } = await renderHook(() => useMenuScrollState())
    const scroll = result.current

    await act(async () => {
      scroll.handleLayout(layoutEvent(200))
      scroll.handleContentSizeChange(160, 500)
    })

    expect(result.current.scrollable).toBe(true)
    expect(scroll.scrollMax.value).toBe(300)

    await act(async () => {
      scroll.handleScroll(scrollEvent({ y: 120 }))
    })

    expect(scroll.scrollY.value).toBe(120)
  })

  test('stays non-scrollable when the content fits', async () => {
    const { result } = await renderHook(() => useMenuScrollState())
    const scroll = result.current

    await act(async () => {
      scroll.handleLayout(layoutEvent(200))
      scroll.handleContentSizeChange(160, 150)
    })

    expect(result.current.scrollable).toBe(false)
    expect(scroll.scrollMax.value).toBe(0)
  })

  test('derives overflow from the scroll event sizes when no layout events land first', async () => {
    const { result } = await renderHook(() => useMenuScrollState())
    const scroll = result.current

    await act(async () => {
      scroll.handleScroll(scrollEvent({ contentHeight: 500, layoutHeight: 200, y: 40 }))
    })

    expect(result.current.scrollable).toBe(true)
    expect(scroll.scrollMax.value).toBe(300)
    expect(scroll.scrollY.value).toBe(40)
  })

  test('drops back to non-scrollable when the content shrinks to fit', async () => {
    const { result } = await renderHook(() => useMenuScrollState())
    const scroll = result.current

    await act(async () => {
      scroll.handleLayout(layoutEvent(200))
      scroll.handleContentSizeChange(160, 500)
    })
    expect(result.current.scrollable).toBe(true)

    await act(async () => {
      scroll.handleContentSizeChange(160, 180)
    })

    expect(result.current.scrollable).toBe(false)
    expect(scroll.scrollMax.value).toBe(0)
  })
})
