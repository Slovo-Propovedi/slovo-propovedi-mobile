import { act, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, withSpring, withTiming } from 'react-native-reanimated'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import {
  queuePagerPageAtom,
  queuePagerPageHeightSv,
  queuePagerProgressSv,
} from '../../model/queuePagerState'
import { PlaylistHistoryView } from './PlaylistHistoryView'
import { QueuePager } from './QueuePager'
import { HISTORY_PREWARM_DELAY_MS } from './useHistoryPrewarm'

jest.mock('./PlaylistHistoryView', () => ({
  PlaylistHistoryView: jest.fn(() => null),
}))

const INSETS = { left: 0, right: 0, top: 0 }
const PAGE_HEIGHT = 400
const QUEUE_CHILD_TEXT = 'queue-page-child'

interface HistoryViewProps {
  isHistoryReady: boolean
  isShown?: boolean
  onBackToQueue: () => void
}

const latestHistoryProps = () =>
  jest.mocked(PlaylistHistoryView).mock.calls.at(-1)?.[0] as HistoryViewProps

interface TransformStyle {
  transform: Array<{ translateY: number | string }>
}

const renderPager = async (ctx = getSharedTestCtx(), isMorphing = false, isOpen = true) =>
  renderWithProviders(
    <QueuePager
      insets={INSETS}
      isOpen={isOpen}
      audioId='sermon-1'
      isMorphing={isMorphing}
      queueScrollY={makeMutable(0)}
    >
      <Text>{QUEUE_CHILD_TEXT}</Text>
    </QueuePager>,
    { ctx },
  )

describe('<QueuePager>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    queuePagerProgressSv.value = 0
    queuePagerPageHeightSv.value = 0
    queuePagerPageAtom(getSharedTestCtx(), 'queue')
  })

  test('renders the history page above the queue page', async () => {
    await renderPager()

    expect(PlaylistHistoryView).toHaveBeenCalled()
    expect(latestHistoryProps().isHistoryReady).toBe(false)
    expect(screen.getByText(QUEUE_CHILD_TEXT)).toBeTruthy()
  })

  test('prewarms the history page only after the queue morph settles', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    try {
      const ctx = getSharedTestCtx()
      const view = await renderPager(ctx, true)

      expect(latestHistoryProps().isHistoryReady).toBe(false)
      await act(async () => {
        jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS * 2)
      })
      expect(latestHistoryProps().isHistoryReady).toBe(false)

      await view.rerender(
        <QueuePager
          insets={INSETS}
          audioId='sermon-1'
          isMorphing={false}
          queueScrollY={makeMutable(0)}
        >
          <Text>{QUEUE_CHILD_TEXT}</Text>
        </QueuePager>,
      )
      expect(latestHistoryProps().isHistoryReady).toBe(false)

      await act(async () => {
        jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS)
      })
      expect(latestHistoryProps().isHistoryReady).toBe(true)
    } finally {
      jest.useRealTimers()
    }
  })

  test('cancels the pending history prewarm when the close morph starts', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    try {
      const ctx = getSharedTestCtx()
      const view = await renderPager(ctx, false)

      await view.rerender(
        <QueuePager isMorphing insets={INSETS} audioId='sermon-1' queueScrollY={makeMutable(0)}>
          <Text>{QUEUE_CHILD_TEXT}</Text>
        </QueuePager>,
      )
      await act(async () => {
        jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS * 2)
      })
      expect(latestHistoryProps().isHistoryReady).toBe(false)
    } finally {
      jest.useRealTimers()
    }
  })

  test('lays out the pager column at a real height on the first commit before the clip measures', async () => {
    await renderPager()

    const columns = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return Array.isArray(style?.transform) && typeof style?.height === 'number'
    })
    const column = columns?.find(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.height !== undefined && style.height !== 0
    })

    if (!column) throw new Error('the pager column was not laid out on the first commit')
    const style = StyleSheet.flatten(column.props.style)

    expect(style.height).toBeGreaterThan(0)
    expect(style.transform?.[0]).toEqual({ translateY: '-50%' })
  })

  test('starts every fresh mount on the queue page', async () => {
    const ctx = getSharedTestCtx()
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1

    await renderPager(ctx)

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
  })

  test('pins the pager to the queue page when the cover morph starts', async () => {
    const ctx = getSharedTestCtx()
    const view = await renderPager(ctx)

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
      queuePagerProgressSv.value = 0.6
    })
    await view.rerender(
      <QueuePager isMorphing insets={INSETS} audioId='sermon-1' queueScrollY={makeMutable(0)}>
        <Text>{QUEUE_CHILD_TEXT}</Text>
      </QueuePager>,
    )

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    // Static pin: no switch animation runs under the cover morph.
    expect(withTiming).not.toHaveBeenCalled()
  })

  test('keeps only the visible page out of the hidden state', async () => {
    const ctx = getSharedTestCtx()
    const { container } = await renderPager(ctx)

    expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(1)

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })

    expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(1)
  })

  test('returns to the queue when the history page asks', async () => {
    const ctx = getSharedTestCtx()
    await renderPager(ctx)
    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
      queuePagerProgressSv.value = 1
    })
    const historyProps = jest.mocked(PlaylistHistoryView).mock.calls.at(-1)?.[0] as HistoryViewProps
    jest.clearAllMocks()

    await act(async () => {
      historyProps.onBackToQueue()
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    // One timing writer lands the column on the queue rest; no competing spring.
    expect(withTiming).toHaveBeenCalledTimes(1)
    expect(withTiming).toHaveBeenLastCalledWith(0, expect.objectContaining({ duration: 250 }))
    expect(withSpring).not.toHaveBeenCalled()
  })

  test('hands focus to the queue page band control when returning from history', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      await renderPager(ctx)
      await act(async () => {
        queuePagerPageAtom(ctx, 'history')
        queuePagerProgressSv.value = 1
      })
      const historyProps = jest
        .mocked(PlaylistHistoryView)
        .mock.calls.at(-1)?.[0] as HistoryViewProps

      await act(async () => {
        historyProps.onBackToQueue()
      })

      expect(ctx.get(queuePagerPageAtom)).toBe('queue')
      expect(ctx.get(playerFocusRequestAtom)).toBe('openHistory')
    } finally {
      restorePlatform.restore()
    }
  })

  test('moves the column with one offset: history from above at progress 0 to rest at 1', async () => {
    const worklets: Array<() => TransformStyle> = []
    const spy = jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((
      worklet: () => TransformStyle,
    ) => {
      worklets.push(worklet)
      return worklet()
    }) as unknown as typeof Reanimated.useAnimatedStyle)

    try {
      await renderPager()
      const clip = screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          typeof node.props.onLayout === 'function' &&
          style?.flex === 1 &&
          style?.overflow === 'hidden'
        )
      })
      const clipNode = clip?.[0]
      await act(async () => {
        clipNode?.props.onLayout?.({ nativeEvent: { layout: { height: PAGE_HEIGHT } } })
      })
      const columnWorklet = worklets.find(
        worklet => worklet().transform?.[0]?.translateY === '-50%',
      )
      if (!columnWorklet) throw new Error('pager column worklet was not registered')

      expect(columnWorklet()).toEqual({ transform: [{ translateY: '-50%' }] })
      queuePagerProgressSv.value = 0.5
      expect(columnWorklet()).toEqual({ transform: [{ translateY: '-25%' }] })
      queuePagerProgressSv.value = 1
      expect(columnWorklet()).toEqual({ transform: [{ translateY: '0%' }] })
    } finally {
      spy.mockRestore()
    }
  })

  test('mirrors the measured page height to the shared channel used by the persistent queue layers', async () => {
    await renderPager()
    const clip = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return (
        typeof node.props.onLayout === 'function' &&
        style?.flex === 1 &&
        style?.overflow === 'hidden'
      )
    })[0]

    await act(async () => {
      clip?.props.onLayout?.({ nativeEvent: { layout: { height: PAGE_HEIGHT } } })
    })

    expect(queuePagerPageHeightSv.value).toBe(PAGE_HEIGHT)
  })

  test('exposes the history scrollbar only when the settled queue shows the history page', async () => {
    const ctx = getSharedTestCtx()
    const view = await renderPager(ctx)

    expect(latestHistoryProps().isShown).toBe(false)

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })
    expect(latestHistoryProps().isShown).toBe(true)

    await view.rerender(
      <QueuePager
        isOpen
        isMorphing
        insets={INSETS}
        audioId='sermon-1'
        queueScrollY={makeMutable(0)}
      >
        <Text>{QUEUE_CHILD_TEXT}</Text>
      </QueuePager>,
    )
    expect(latestHistoryProps().isShown).toBe(false)

    await view.rerender(
      <QueuePager
        isOpen={false}
        insets={INSETS}
        audioId='sermon-1'
        isMorphing={false}
        queueScrollY={makeMutable(0)}
      >
        <Text>{QUEUE_CHILD_TEXT}</Text>
      </QueuePager>,
    )
    expect(latestHistoryProps().isShown).toBe(false)
  })
})
