import { renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { useSliderDpadFocusScroll } from './useSliderDpadFocusScroll'

const scrollToOffset = jest.fn()

const createList = () => ({ scrollToOffset })

const renderDpadScroll = async (
  targets: Record<number, number> = {},
  forwardScrollRef = jest.fn(),
) => {
  const getColumnScrollTarget = jest.fn<null | number, [number]>(
    columnIndex => targets[columnIndex] ?? null,
  )
  const { result } = await renderHook(() =>
    useSliderDpadFocusScroll(getColumnScrollTarget, forwardScrollRef),
  )

  return { forwardScrollRef, result }
}

describe('useSliderDpadFocusScroll', () => {
  beforeEach(() => {
    scrollToOffset.mockClear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('scrolls the focused column to its centre target on android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderDpadScroll({ 3: 320 })

    result.current.scrollRef(createList())
    result.current.onFocusColumn?.(3)

    expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 320 })
  })

  test('keeps the leading columns still through a zero target', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderDpadScroll({ 0: 0 })

    result.current.scrollRef(createList())
    result.current.onFocusColumn?.(0)

    expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 0 })
  })

  test('does not scroll without a list or a column target', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderDpadScroll({})

    expect(() => result.current.onFocusColumn?.(5)).not.toThrow()
    result.current.scrollRef(createList())
    result.current.onFocusColumn?.(5)

    expect(scrollToOffset).not.toHaveBeenCalled()
  })

  test('ignores a ref instance without a scroll method', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderDpadScroll({ 1: 120 })

    result.current.scrollRef({ current: null })
    result.current.onFocusColumn?.(1)

    expect(scrollToOffset).not.toHaveBeenCalled()
  })

  test('forwards every list instance to the downstream ref', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { forwardScrollRef, result } = await renderDpadScroll()
    const list = createList()

    result.current.scrollRef(list)
    result.current.scrollRef(null)

    expect(forwardScrollRef).toHaveBeenNthCalledWith(1, list)
    expect(forwardScrollRef).toHaveBeenNthCalledWith(2, null)
  })

  test.each(['ios', 'web'] as const)('exposes no focus scroll on %s', async platform => {
    jest.replaceProperty(Platform, 'OS', platform)
    const { result } = await renderDpadScroll({ 2: 200 })

    expect(result.current.onFocusColumn).toBeUndefined()
  })
})
