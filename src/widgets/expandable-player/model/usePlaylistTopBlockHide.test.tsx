import { act, render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import {
  getPlaylistTopBlockMotion,
  PLAYLIST_TOP_POINTER_HIDE_PROGRESS,
} from '../lib/getPlaylistTopBlockMotion'
import { usePlaylistTopBlockHide } from './usePlaylistTopBlockHide'

type AnimatedPose = { opacity: number } | { transform: Array<{ translateY: number }> }

interface Reaction {
  prepare: () => boolean
  react: (hidden: boolean, previous: boolean | null) => void
}

const COMPACT_ROW_HEIGHT = 80

const worklets: Array<() => AnimatedPose> = []
const reactions: Reaction[] = []
const scrollRef: { current: null | SharedValue<number> } = { current: null }
const hiddenRef: { current: boolean } = { current: false }

const Harness = ({
  compactRowHeight,
  onHidden,
  onScroll,
}: {
  compactRowHeight: number
  onHidden: (isHidden: boolean) => void
  onScroll: (scrollY: SharedValue<number>) => void
}) => {
  const scrollY = useSharedValue(0)
  onScroll(scrollY)
  onHidden(usePlaylistTopBlockHide(scrollY, compactRowHeight).isHidden)

  return <Text>harness</Text>
}

const requireScrollValue = (): SharedValue<number> => {
  const scrollY = scrollRef.current
  if (!scrollY) throw new Error('scroll value was not exposed')

  return scrollY
}

const renderHarness = async (compactRowHeight = COMPACT_ROW_HEIGHT) => {
  worklets.length = 0
  reactions.length = 0
  scrollRef.current = null
  hiddenRef.current = false

  await render(
    <Harness
      compactRowHeight={compactRowHeight}
      onScroll={scrollY => {
        scrollRef.current = scrollY
      }}
      onHidden={isHidden => {
        hiddenRef.current = isHidden
      }}
    />,
  )

  const scrollY = requireScrollValue()
  if (worklets.length < 2) throw new Error('compact and overlay styles were not registered')
  if (reactions.length === 0) throw new Error('hidden reaction was not registered')

  return {
    compactWorklet: worklets[0],
    overlayWorklet: worklets[1],
    reaction: reactions[0],
    scrollY,
  }
}

describe('usePlaylistTopBlockHide', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((
      worklet: () => AnimatedPose,
    ) => {
      worklets.push(worklet)
    }) as unknown as typeof Reanimated.useAnimatedStyle)
    jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      prepare: Reaction['prepare'],
      react: Reaction['react'],
    ) => {
      reactions.push({ prepare, react })
    }) as unknown as typeof Reanimated.useAnimatedReaction)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('tracks the offset with the pure motion for the compact row and the overlay', async () => {
    const { compactWorklet, overlayWorklet, scrollY } = await renderHarness()

    for (const offset of [0, COMPACT_ROW_HEIGHT / 2, COMPACT_ROW_HEIGHT, 500]) {
      scrollY.value = offset

      const { compactOpacity, overlayTranslateY } = getPlaylistTopBlockMotion(
        offset,
        COMPACT_ROW_HEIGHT,
      )

      expect(compactWorklet()).toEqual({ opacity: compactOpacity })
      expect(overlayWorklet()).toEqual({ transform: [{ translateY: overlayTranslateY }] })
    }
  })

  test('drops the overlay slide but keeps the fade when reduced motion is on', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true)

    const { compactWorklet, overlayWorklet, scrollY } = await renderHarness()

    scrollY.value = COMPACT_ROW_HEIGHT / 2

    expect(compactWorklet()).toEqual({ opacity: 0.5 })
    expect(overlayWorklet()).toEqual({ transform: [{ translateY: 0 }] })
  })

  test('flips the hidden pointer state only once the row is almost faded out', async () => {
    const { reaction, scrollY } = await renderHarness()

    scrollY.value = COMPACT_ROW_HEIGHT / 2
    expect(reaction.prepare()).toBe(false)

    scrollY.value = COMPACT_ROW_HEIGHT * PLAYLIST_TOP_POINTER_HIDE_PROGRESS
    await act(async () => {
      reaction.react(reaction.prepare(), false)
    })

    expect(hiddenRef.current).toBe(true)
  })

  test('reports the row touchable again once it is scrolled back to the top', async () => {
    const { reaction, scrollY } = await renderHarness()

    scrollY.value = COMPACT_ROW_HEIGHT
    await act(async () => {
      reaction.react(reaction.prepare(), false)
    })
    expect(hiddenRef.current).toBe(true)

    scrollY.value = 0
    await act(async () => {
      reaction.react(reaction.prepare(), true)
    })

    expect(hiddenRef.current).toBe(false)
  })
})
