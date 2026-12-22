import { act, renderHook } from '@testing-library/react-native'
import { type ViewInstance } from 'react-native'
import { useSliderDpadChain } from './useSliderDpadChain'

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(node => {
  if (typeof node !== 'object' || node === null) return null
  const id = Reflect.get(node, 'id')

  return typeof id === 'number' ? id : null
})

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('../../../lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => true,
}))

const node = (id: number) => ({ id, requestTVFocus: jest.fn() })

describe('useSliderDpadChain', () => {
  beforeEach(() => {
    mockFindNodeHandle.mockClear()
  })

  test('sorts adjacency by explicit slider index, not by registration order', async () => {
    const { result } = await renderHook(() => useSliderDpadChain())
    const chain = result.current
    const headers = [node(10), node(11), node(12)]
    const firstCards = [node(20), node(21), node(22)]
    const lastCards = [node(30), node(31), node(32)]

    await act(async () => {
      // Register out of render order: slider 2 first, then 0, then 1.
      chain.registerShape(2, 1, 1)
      chain.registerShape(0, 1, 1)
      chain.registerShape(1, 1, 1)
      chain.getHeaderRef(2)(headers[2] as unknown as ViewInstance)
      chain.getHeaderRef(0)(headers[0] as unknown as ViewInstance)
      chain.getHeaderRef(1)(headers[1] as unknown as ViewInstance)
      for (let sliderIndex = 0; sliderIndex < 3; sliderIndex += 1)
        chain.getCardRef(
          sliderIndex,
          0,
        )((sliderIndex === 0 ? firstCards[0] : lastCards[sliderIndex]) as unknown as ViewInstance)
    })

    expect(chain.getFirstHeaderNode()).toBe(headers[0])
    expect(chain.getFirstHeaderTag()).toBe(10)
    expect(chain.getLastHeaderTag()).toBe(12)
    expect(chain.getLastSliderLastCardTag()).toBe(32)
    expect(chain.getHeaderTag(0)).toBe(10)
    expect(chain.getNextHeaderTag(0)).toBe(11)
    expect(chain.getNextHeaderTag(1)).toBe(12)
    expect(chain.getPrevLastCardTag(2)).toBe(31)
    expect(chain.getPrevLastCardTag(1)).toBe(20)
  })
})
