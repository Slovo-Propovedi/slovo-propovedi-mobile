import { act, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { isSearchFieldFocusedAtom } from 'features/sermon-search/@x/barMorph'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { ExpandStagingContext } from '../FullscreenContent/expandStagingContext'
import { type FullscreenControlsFocus } from '../FullscreenContent/fullscreenControlsFocus.types'
import { FullscreenTvFocusProvider } from '../FullscreenContent/fullscreenTvFocusContext'
import { MiniPillFocusProvider } from './miniPillFocusContext'
import { PersistentTransport } from './PersistentTransport'

const PLAYER_FULLSCREEN_CONTROLS = 'player-fullscreen.controls'
const MINI_PLAY_TARGET = 'player.mini-play-pause'

const mockState = {
  focusRef: jest.fn(),
  focusTargetCalls: [] as unknown[][],
  mountCount: 0,
  onboardingIds: [] as string[],
  onboardingRefs: new Map<string, jest.Mock>(),
  pillTargets: new Map<number, { focusable: boolean; hasTVPreferredFocus: boolean }>(),
  props: [] as Array<Record<string, unknown>>,
  releaseInitialFocus: jest.fn(),
  seekTo: jest.fn(),
  startSeek: jest.fn(),
  stopSeek: jest.fn(),
  wide: false,
}

jest.mock('entities/player', () => {
  const { Text } = jest.requireActual('react-native')
  const { useEffect: useMockEffect } = jest.requireActual('react')
  const { atom: createAtom } = jest.requireActual('@reatom/framework')

  return {
    durationAtom: createAtom(0, 'persistentTransportTestDuration'),
    positionAtom: createAtom(0, 'persistentTransportTestPosition'),
    SermonPlayerControls: (props: Record<string, unknown>) => {
      useMockEffect(() => {
        mockState.mountCount += 1
      }, [])
      mockState.props.push(props)

      return <Text testID='persistent-controls'>controls</Text>
    },
    usePlayer: () => ({ seekTo: mockState.seekTo }),
    useSeekControls: () => ({ startSeek: mockState.startSeek, stopSeek: mockState.stopSeek }),
  }
})

jest.mock('features/onboarding', () => ({
  useOnboardingTargetRef: (id: string) => {
    if (!mockState.onboardingIds.includes(id)) mockState.onboardingIds.push(id)
    const ref = jest.fn()
    mockState.onboardingRefs.set(id, ref)

    return ref
  },
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useIsWideLayout: () => mockState.wide,
}))

jest.mock('../../lib/usePlayerFocusTarget', () => ({
  usePlayerFocusTarget: (...args: unknown[]) => {
    mockState.focusTargetCalls.push(args)

    return mockState.focusRef
  },
}))

jest.mock('./usePersistentTransportStyle', () => ({
  usePersistentTransportStyle: () => ({
    anchorStyle: { height: 48, width: 300 },
    iconColorStyle: { marker: 'icon-color' },
    nextStyle: { marker: 'next-style' },
    playStyle: { marker: 'play-style' },
    prevStyle: { marker: 'prev-style' },
    rowStyle: { marker: 'row-style' },
  }),
}))

const lastProps = () => mockState.props.at(-1) as Record<string, unknown>

const renderTransport = async ({
  claimsInitialFocus = false,
  expanded = false,
  isExpandedSettled = false,
  mode = 'none' as 'none' | 'tv',
}: {
  claimsInitialFocus?: boolean
  expanded?: boolean
  isExpandedSettled?: boolean
  mode?: 'none' | 'tv'
} = {}) => {
  const progress = makeMutable(0) as SharedValue<number>
  const focusChain: FullscreenControlsFocus = {
    getNode: () => null,
    next: { nextFocusDown: 7 } as never,
    play: { nextFocusDown: 6, onFocus: jest.fn(), ref: jest.fn() } as never,
    prev: { nextFocusDown: 5 } as never,
  }

  const render = (props: {
    claimsInitialFocus: boolean
    expanded: boolean
    isExpandedSettled: boolean
    mode: 'none' | 'tv'
  }) => (
    <FullscreenTvFocusProvider
      value={{
        claimsInitialFocus: props.mode === 'tv' && props.claimsInitialFocus,
        mode: props.mode,
        releaseInitialFocus: mockState.releaseInitialFocus,
      }}
    >
      <ExpandStagingContext.Provider value={{ isSettled: true, progress, reducedMotion: false }}>
        <MiniPillFocusProvider
          value={slot => (mockState.pillTargets.get(slot) ?? { focusable: false }) as never}
        >
          <PersistentTransport
            tabBarHeight={98}
            progress={progress}
            focusChain={focusChain}
            expanded={props.expanded}
            isExpandedSettled={props.isExpandedSettled}
          />
        </MiniPillFocusProvider>
      </ExpandStagingContext.Provider>
    </FullscreenTvFocusProvider>
  )

  const props = { claimsInitialFocus, expanded, isExpandedSettled, mode }
  const view = await renderWithProviders(render(props))

  return {
    ctx: view.ctx,
    focusChain,
    progress,
    rerender: async (next: typeof props) => {
      await view.rerender(render(next))
    },
  }
}

describe('<PersistentTransport> ownership and rest wiring', () => {
  beforeEach(() => {
    mockState.focusTargetCalls.length = 0
    mockState.mountCount = 0
    mockState.onboardingIds.length = 0
    mockState.onboardingRefs.clear()
    mockState.props.length = 0
    mockState.pillTargets.clear()
    mockState.wide = false
    jest.clearAllMocks()
  })

  test('keeps a single continuously mounted transport across rests and the flight', async () => {
    const { progress, rerender } = await renderTransport()

    expect(mockState.mountCount).toBe(1)
    await act(async () => {
      progress.value = 0.5
    })
    await rerender({
      claimsInitialFocus: false,
      expanded: true,
      isExpandedSettled: false,
      mode: 'none',
    })
    await act(async () => {
      progress.value = 1
    })
    await rerender({
      claimsInitialFocus: false,
      expanded: true,
      isExpandedSettled: true,
      mode: 'none',
    })
    await rerender({
      claimsInitialFocus: false,
      expanded: false,
      isExpandedSettled: false,
      mode: 'none',
    })

    expect(mockState.mountCount).toBe(1)
    expect(screen.getAllByTestId('persistent-controls')).toHaveLength(1)
  })

  test('compact collapsed rest wires the pill play focus, hides side buttons and keeps the fullscreen anchor', async () => {
    mockState.pillTargets.set(0, { focusable: true, hasTVPreferredFocus: true })
    const { focusChain } = await renderTransport()
    const props = lastProps() as {
      chrome: {
        buttonColor: string
        buttonHitSlop: number
        iconColorStyle: unknown
        slot: Record<string, Record<string, unknown>>
      }
      focusSlots: { next: unknown; play: unknown; prev: unknown }
      onLongPressSeek?: unknown
      onPressOutSeek?: unknown
      style: unknown
      variant: string
    }

    expect(props.variant).toBe('fullscreen')
    expect(props.style).toEqual({ marker: 'row-style' })
    expect(props.focusSlots).toEqual({
      next: { focusable: false },
      play: { focusable: true, hasTVPreferredFocus: true },
      prev: { focusable: false },
    })
    // The shared web/TV focus seam is wired even while collapsed: a pending
    // keyboard-open request waits for the expand settle instead of focusing
    // the mini pill's play.
    expect(mockState.focusTargetCalls.at(-1)).toEqual([
      'playPause',
      focusChain.play?.ref,
      false,
      true,
    ])
    expect(props.onLongPressSeek).toBeUndefined()
    expect(props.onPressOutSeek).toBeUndefined()
    expect(props.chrome.slot.next).toMatchObject({
      accessibilityElementsHidden: true,
      inert: true,
      layerHitSlop: expect.any(Object),
      layerStyle: { marker: 'next-style' },
      pointerEvents: 'none',
    })
    expect(props.chrome.slot.prev).toMatchObject({
      accessibilityElementsHidden: true,
      inert: true,
      layerStyle: { marker: 'prev-style' },
      pointerEvents: 'none',
    })
    expect(props.chrome.slot.play).toMatchObject({
      layerStyle: { marker: 'play-style' },
    })
    expect(props.chrome.iconColorStyle).toEqual({ marker: 'icon-color' })
    expect(props.chrome.buttonHitSlop).toBeGreaterThan(0)
    expect(mockState.onboardingIds).toEqual(
      expect.arrayContaining([PLAYER_FULLSCREEN_CONTROLS, MINI_PLAY_TARGET]),
    )
    expect(mockState.onboardingRefs.get(MINI_PLAY_TARGET)).toBe(props.chrome.slot.play.layerRef)
    expect(screen.getByTestId('persistent-controls')).toBeTruthy()
  })

  test('wide collapsed rest ships all three pill slots visible and focusable', async () => {
    mockState.wide = true
    mockState.pillTargets.set(1, { focusable: true, hasTVPreferredFocus: false })
    mockState.pillTargets.set(2, { focusable: true, hasTVPreferredFocus: false })
    mockState.pillTargets.set(3, { focusable: true, hasTVPreferredFocus: false })
    await renderTransport()
    const props = lastProps() as {
      chrome: { slot: Record<string, Record<string, unknown>> }
      focusSlots: { next: unknown; play: unknown; prev: unknown }
    }

    expect(props.focusSlots).toEqual({
      next: { focusable: true, hasTVPreferredFocus: false },
      play: { focusable: true, hasTVPreferredFocus: false },
      prev: { focusable: true, hasTVPreferredFocus: false },
    })
    expect(props.chrome.slot.prev).not.toHaveProperty('pointerEvents', 'none')
    expect(props.chrome.slot.next).not.toHaveProperty('pointerEvents', 'none')
    expect(props.chrome.slot.prev).not.toHaveProperty('inert', true)
  })

  test('expanded rest uses the fullscreen chain, TV claim target and seek handlers', async () => {
    const { focusChain } = await renderTransport({
      claimsInitialFocus: true,
      expanded: true,
      isExpandedSettled: true,
      mode: 'tv',
    })
    const props = lastProps() as {
      chrome: { buttonColor: string }
      focusSlots: {
        next?: { nextFocusDown?: number }
        play?: { hasTVPreferredFocus?: boolean; onFocus?: () => void; ref?: unknown }
        prev?: { nextFocusDown?: number }
      }
      onLongPressSeek?: unknown
      onPressOutSeek?: unknown
    }

    expect(props.focusSlots.next).toBe(focusChain.next)
    expect(props.focusSlots.prev).toBe(focusChain.prev)
    expect(props.focusSlots.play?.hasTVPreferredFocus).toBe(true)
    expect(props.focusSlots.play?.ref).toBe(mockState.focusRef)
    expect(mockState.focusTargetCalls.at(-1)).toEqual([
      'playPause',
      focusChain.play?.ref,
      true,
      true,
    ])
    expect(props.onLongPressSeek).toBe(mockState.startSeek)
    expect(props.onPressOutSeek).toBe(mockState.stopSeek)

    await act(async () => {
      props.focusSlots.play?.onFocus?.()
    })
    expect(focusChain.play?.onFocus).toHaveBeenCalledTimes(1)
    expect(mockState.releaseInitialFocus).toHaveBeenCalledTimes(1)
  })

  test('blocks pointer events during the flight, then restores them at rest', async () => {
    const { rerender } = await renderTransport()
    const layer = () =>
      screen.root?.queryAll(
        node =>
          node.props.pointerEvents !== undefined &&
          StyleSheet.flatten(node.props.style)?.position === 'absolute' &&
          Array.isArray(node.props.style) === false,
      )[0]

    expect(layer()?.props.pointerEvents).toBe('box-none')
    await rerender({
      claimsInitialFocus: false,
      expanded: true,
      isExpandedSettled: false,
      mode: 'none',
    })
    expect(layer()?.props.pointerEvents).toBe('none')
    await rerender({
      claimsInitialFocus: false,
      expanded: false,
      isExpandedSettled: false,
      mode: 'none',
    })
    expect(layer()?.props.pointerEvents).toBe('box-none')
  })

  test('is inert while the expand flight is staged and active at rest', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const progress = makeMutable(0) as SharedValue<number>
      const focusChain: FullscreenControlsFocus = { getNode: () => null }
      const tree = (isSettled: boolean) => (
        <ExpandStagingContext.Provider value={{ isSettled, progress, reducedMotion: false }}>
          <PersistentTransport
            tabBarHeight={98}
            progress={progress}
            expanded={!isSettled}
            focusChain={focusChain}
            isExpandedSettled={false}
          />
        </ExpandStagingContext.Provider>
      )
      const view = await renderWithProviders(tree(false))
      const getLayer = () => screen.root?.queryAll(node => node.props.inert === true)[0]

      expect(getLayer()).toBeTruthy()
      await view.rerender(tree(true))
      expect(getLayer()).toBeUndefined()
    } finally {
      restore.restore()
    }
  })

  test('hides from assistive tech and pointer while the pill is tucked under search', async () => {
    const { ctx } = await renderTransport()

    await act(async () => {
      isSearchFieldFocusedAtom(ctx, true)
    })
    const hidden = screen.root?.queryAll(
      node =>
        node.props.importantForAccessibility === 'no-hide-descendants' &&
        node.props.pointerEvents === 'none',
    )[0]

    expect(hidden).toBeTruthy()
  })
})
