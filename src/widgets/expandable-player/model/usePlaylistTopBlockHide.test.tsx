import { act, render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import {
  getPlaylistTopBlockMotion,
  PLAYLIST_TOP_HIDE_START,
} from '../lib/getPlaylistTopBlockMotion'
import { usePlaylistTopBlockHide } from './usePlaylistTopBlockHide'

interface BlockStyle {
  opacity: number
  transform: Array<{ translateY: number }>
}

interface Reaction {
  prepare: () => boolean
  react: (hidden: boolean, previous: boolean | null) => void
}

const worklets: Array<() => BlockStyle> = []
const reactions: Reaction[] = []
const scrollRef: { current: null | SharedValue<number> } = { current: null }
const hiddenRef: { current: boolean } = { current: false }

const Harness = ({
  enabled,
  onHidden,
  onScroll,
}: {
  enabled: boolean
  onHidden: (isHidden: boolean) => void
  onScroll: (scrollY: SharedValue<number>) => void
}) => {
  const scrollY = useSharedValue(0)
  onScroll(scrollY)
  onHidden(usePlaylistTopBlockHide(scrollY, enabled).isHidden)

  return <Text>harness</Text>
}

const requireScrollValue = (): SharedValue<number> => {
  const scrollY = scrollRef.current
  if (!scrollY) throw new Error('scroll value was not exposed')

  return scrollY
}

const renderHarness = async (enabled = true) => {
  worklets.length = 0
  reactions.length = 0
  scrollRef.current = null
  hiddenRef.current = false

  await render(
    <Harness
      enabled={enabled}
      onScroll={scrollY => {
        scrollRef.current = scrollY
      }}
      onHidden={isHidden => {
        hiddenRef.current = isHidden
      }}
    />,
  )

  const scrollY = requireScrollValue()
  if (worklets.length === 0) throw new Error('block style was not registered')
  if (reactions.length === 0) throw new Error('hidden reaction was not registered')

  return { reaction: reactions[0], scrollY, worklet: worklets[0] }
}

describe('usePlaylistTopBlockHide', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: () => BlockStyle) => {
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

  test('tracks the scroll offset with the pure motion function', async () => {
    const { scrollY, worklet } = await renderHarness()

    for (const offset of [0, PLAYLIST_TOP_HIDE_START + 16, 500]) {
      scrollY.value = offset

      const { opacity, translateY } = getPlaylistTopBlockMotion(offset)

      expect(worklet()).toEqual({ opacity, transform: [{ translateY }] })
    }
  })

  test('stays fully visible while scrolling is disabled', async () => {
    const { scrollY, worklet } = await renderHarness(false)

    scrollY.value = 1000

    expect(worklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })
  })

  test('flips the hidden pointer state only after the block is faded out', async () => {
    const { reaction, scrollY } = await renderHarness()

    scrollY.value = PLAYLIST_TOP_HIDE_START + 100
    await act(async () => {
      reaction.react(reaction.prepare(), false)
    })

    expect(hiddenRef.current).toBe(true)
  })

  test('reports the block visible again once it is scrolled back to the top', async () => {
    const { reaction, scrollY } = await renderHarness()

    scrollY.value = PLAYLIST_TOP_HIDE_START + 100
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

  test('never reports hidden while scrolling is disabled', async () => {
    const { reaction, scrollY } = await renderHarness(false)

    scrollY.value = 1000

    expect(reaction.prepare()).toBe(false)
  })
})
