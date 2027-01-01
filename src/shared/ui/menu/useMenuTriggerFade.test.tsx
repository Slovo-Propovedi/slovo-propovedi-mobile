import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
import { useMenuTriggerFade } from './useMenuTriggerFade'

type StyleWorklet = () => { opacity?: number }

const shared = (value: number) => ({ value }) as SharedValue<number>
const worklets: StyleWorklet[] = []

describe('useMenuTriggerFade', () => {
  beforeEach(() => {
    worklets.length = 0
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(((value: number) =>
        shared(value)) as unknown as typeof Reanimated.useSharedValue)
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
    jest.spyOn(Reanimated, 'withTiming').mockImplementation(((value: number) => value) as never)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('returns full opacity when closed', async () => {
    await renderHook(() => useMenuTriggerFade(false))

    expect(worklets[0]()).toEqual({ opacity: 1 })
  })

  test('returns zero opacity when open', async () => {
    await renderHook(() => useMenuTriggerFade(true))

    expect(worklets[0]()).toEqual({ opacity: 0 })
  })

  test('animates to zero on open and back on close', async () => {
    const { rerender } = await renderHook(
      ({ open }: { open: boolean }) => useMenuTriggerFade(open),
      {
        initialProps: { open: false },
      },
    )

    await rerender({ open: true })
    expect(Reanimated.withTiming).toHaveBeenCalledWith(0, { duration: 100 })

    await rerender({ open: false })
    expect(Reanimated.withTiming).toHaveBeenCalledWith(1, { duration: 180 })
  })
})
