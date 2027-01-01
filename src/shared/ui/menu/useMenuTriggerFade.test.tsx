import { renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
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
    jest.spyOn(Reanimated, 'withDelay')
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

  test('keeps the button visible until the bubble covers it, then dissolves it underneath', async () => {
    const { rerender } = await renderHook(
      ({ open }: { open: boolean }) => useMenuTriggerFade(open),
      {
        initialProps: { open: false },
      },
    )

    await rerender({ open: true })
    expect(Reanimated.withDelay).toHaveBeenCalledWith(25, 0)
    expect(Reanimated.withTiming).toHaveBeenCalledWith(0, { duration: 60 })
  })

  test('brings the button back as the collapsing bubble reaches it', async () => {
    const { rerender } = await renderHook(
      ({ open }: { open: boolean }) => useMenuTriggerFade(open),
      {
        initialProps: { open: true },
      },
    )

    await rerender({ open: false })
    expect(Reanimated.withDelay).toHaveBeenCalledWith(150, 1)
    expect(Reanimated.withTiming).toHaveBeenCalledWith(1, { duration: 70 })
  })

  describe('on TV', () => {
    let isTvSpy: jest.SpyInstance

    beforeEach(() => {
      isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    })

    afterEach(() => {
      isTvSpy.mockRestore()
    })

    test('hides and shows the trigger instantly without animation', async () => {
      jest.mocked(Reanimated.withTiming).mockClear()
      const { rerender } = await renderHook(
        ({ open }: { open: boolean }) => useMenuTriggerFade(open),
        {
          initialProps: { open: false },
        },
      )

      await rerender({ open: true })
      expect(worklets.at(-1)?.()).toEqual({ opacity: 0 })

      await rerender({ open: false })
      expect(worklets.at(-1)?.()).toEqual({ opacity: 1 })
      expect(Reanimated.withTiming).not.toHaveBeenCalled()
      expect(Reanimated.withDelay).not.toHaveBeenCalled()
    })
  })
})
