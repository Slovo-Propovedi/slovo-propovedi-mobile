import { act, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getFullscreenFavoritesRect, getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import {
  getWidePlayerComposition,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { ExpandStagingContext } from '../FullscreenContent/expandStagingContext'
import { type FullscreenControlsFocus } from '../FullscreenContent/fullscreenControlsFocus.types'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { PersistentFavorites } from './PersistentFavorites'
import { createStyles } from './styles'

const STYLES = createStyles(LightTheme)

let mockWindowHeight = 800
let mockWindowWidth = 400

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
  useLayoutBaseWidth: () => 400,
  useNativeFrameInsets: () => null,
  useNativeWindowFrame: () => null,
}))

jest.mock('shared/lib/list-navigation', () => ({
  ...jest.requireActual('shared/lib/list-navigation'),
  useFocusTarget: (slot: string) => (slot === 'sheetList' ? 77 : undefined),
  useFocusTargetRegistration: () => jest.fn(),
  useSheetChromeDownFocus: () => ({
    focusHandlersFor: (slot: string) => ({ chromeDown: slot }),
  }),
}))

const mockFavoritesProps: Array<Record<string, unknown>> = []
let mockFavoritesMounts = 0

jest.mock('../FullscreenContent/PlayerFavoriteButtons', () => {
  const { Text } = jest.requireActual('react-native')
  const { useEffect } = jest.requireActual('react')

  return {
    PlayerFavoriteButtons: (props: Record<string, unknown>) => {
      useEffect(() => {
        mockFavoritesMounts += 1
      }, [])
      mockFavoritesProps.push(props)

      return <Text>favorite-buttons</Text>
    },
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const FOCUS_CHAIN: FullscreenControlsFocus = {
  addToPlaylist: { nextFocusUp: 2 },
  favorite: { nextFocusUp: 1 },
  getNode: () => null,
}

type PoseWorklet = () => { opacity: number; transform: Array<Record<string, number>> }

const worklets: PoseWorklet[] = []

const renderFavorites = async ({
  expanded = true,
  geometry,
  isExpandedSettled = true,
  isMorphing = false,
  showPlaylist = false,
  isQueueSurface = showPlaylist,
  morphProgress = 0,
  pageHeight = 0,
  pagerProgress = 0,
  progress = 1,
}: {
  expanded?: boolean
  geometry?: ExpandFlightGeometry
  isExpandedSettled?: boolean
  isMorphing?: boolean
  isQueueSurface?: boolean
  morphProgress?: number
  pageHeight?: number
  pagerProgress?: number
  progress?: number
  showPlaylist?: boolean
} = {}) => {
  mockFavoritesProps.length = 0
  mockFavoritesMounts = 0
  worklets.length = 0
  playlistScrollYSv.value = 0
  queuePagerProgressSv.value = pagerProgress
  queuePagerPageHeightSv.value = pageHeight
  const resolvedGeometry = geometry ?? makeGeometry()
  const progressSv = makeMutable(progress)
  const morphSv = makeMutable(morphProgress)
  const stagingProgress = makeMutable(progress)

  const view = await renderWithProviders(
    <ExpandFlightProvider value={resolvedGeometry}>
      <ExpandStagingContext.Provider
        value={{
          isSettled: expanded && isExpandedSettled,
          progress: stagingProgress,
          reducedMotion: false,
        }}
      >
        <PersistentFavorites
          audio={AUDIO}
          styles={STYLES}
          expanded={expanded}
          progress={progressSv}
          isMorphing={isMorphing}
          morphProgress={morphSv}
          focusChain={FOCUS_CHAIN}
          onAddToPlaylist={jest.fn()}
          isQueueSurface={isQueueSurface}
          isExpandedSettled={isExpandedSettled}
        />
      </ExpandStagingContext.Provider>
    </ExpandFlightProvider>,
  )
  const ctx = view.ctx
  await act(async () => {
    showPlaylistAtom(ctx, showPlaylist)
  })

  return { geometry: resolvedGeometry, morphSv, progressSv, view }
}

const lastPose = (): PoseWorklet => {
  const worklet = worklets.at(-1)
  if (!worklet) throw new Error('favorites pose was not evaluated')

  return worklet
}

const lastClipTop = (): number => {
  const worklet = worklets[0] as unknown as (() => { top?: number }) | undefined
  const clip = worklet?.()

  return clip?.top ?? 0
}

describe('<PersistentFavorites>', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: PoseWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('stays one mounted cluster while the queue morph runs', async () => {
    const { morphSv, progressSv, view } = await renderFavorites({ isQueueSurface: true })
    const first = screen.getByText('favorite-buttons')

    for (const value of [0.2, 0.5, MORPH_ARTWORK_END, 1]) {
      morphSv.value = value
      progressSv.value = 1
      await view.rerender(
        <ExpandFlightProvider value={makeGeometry()}>
          <ExpandStagingContext.Provider
            value={{ isSettled: true, progress: progressSv, reducedMotion: false }}
          >
            <PersistentFavorites
              expanded
              audio={AUDIO}
              isQueueSurface
              styles={STYLES}
              isExpandedSettled
              isMorphing={false}
              progress={progressSv}
              morphProgress={morphSv}
              focusChain={FOCUS_CHAIN}
              onAddToPlaylist={jest.fn()}
            />
          </ExpandStagingContext.Provider>
        </ExpandFlightProvider>,
      )
      expect(screen.getByText('favorite-buttons')).toBe(first)
    }
    expect(mockFavoritesMounts).toBe(1)
  })

  test('rests on the fullscreen TrackInfoRow favorites slot with the cover view', async () => {
    const { geometry } = await renderFavorites()
    const full = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    const pose = lastPose()()
    const artifactStyle = StyleSheet.flatten(
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.position === 'absolute',
      )?.[0]?.props.style,
    )

    expect(pose.opacity).toBe(1)
    expect(pose.transform[0].translateX).toBe(0)
    expect(pose.transform[1].translateY).toBe(0)
    expect(full.width).toBeGreaterThan(0)
    expect(artifactStyle).toBeDefined()
    expect(geometry.screenWidthShared.value).toBe(400)
  })

  test('flies to the compact queue row favorites slot over the artwork window', async () => {
    const { geometry, morphSv, progressSv, view } = await renderFavorites({
      isQueueSurface: true,
      morphProgress: MORPH_ARTWORK_END,
      showPlaylist: true,
    })
    const compact = getQueueCompactSlots(geometry).favorites
    const full = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    morphSv.value = MORPH_ARTWORK_END
    progressSv.value = 1
    const pose = lastPose()()

    expect(pose.opacity).toBe(1)
    expect(full.left + pose.transform[0].translateX).toBeCloseTo(compact.left, 6)
    expect(full.top + pose.transform[1].translateY).toBeCloseTo(compact.top, 6)

    // Halfway through the artwork window the cluster is halfway across.
    morphSv.value = MORPH_ARTWORK_END / 2
    const mid = lastPose()()

    expect(full.left + mid.transform[0].translateX).toBeCloseTo((full.left + compact.left) / 2, 6)
    expect(full.top + mid.transform[1].translateY).toBeCloseTo((full.top + compact.top) / 2, 6)
    expect(view).toBeDefined()
  })

  test('follows the queue scroll offset at queue rest', async () => {
    const { geometry, morphSv, progressSv, view } = await renderFavorites({
      isQueueSurface: true,
      morphProgress: 1,
      showPlaylist: true,
    })
    const compact = getQueueCompactSlots(geometry).favorites
    const full = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    playlistScrollYSv.value = 30
    morphSv.value = 1
    progressSv.value = 1
    const pose = lastPose()()

    expect(full.top + lastClipTop() + pose.transform[1].translateY).toBeCloseTo(compact.top - 30, 6)
    expect(view).toBeDefined()
  })

  test('hides and becomes inert when the fullscreen cover is not settled or the player is collapsed', async () => {
    await renderFavorites({ expanded: false, isExpandedSettled: false, progress: 0 })
    const pose = lastPose()()

    expect(pose.opacity).toBe(0)
    const hidden = screen.root?.queryAll(
      node => node.props.importantForAccessibility === 'no-hide-descendants',
    )

    expect(hidden?.length).toBeGreaterThan(0)
  })

  test('uses the fullscreen focus chain with the cover view', async () => {
    await renderFavorites()
    const focus = mockFavoritesProps.at(-1)?.focus as
      { addToPlaylist?: { nextFocusUp?: number }; favorite?: { nextFocusUp?: number } } | undefined

    expect(focus?.favorite?.nextFocusUp).toBe(1)
    expect(focus?.addToPlaylist?.nextFocusUp).toBe(2)
  })

  test('retargets the queue focus chain at compact-row focus seams at queue rest', async () => {
    await renderFavorites({ isQueueSurface: true, morphProgress: 1, showPlaylist: true })
    const focus = mockFavoritesProps.at(-1)?.focus as
      | {
          addToPlaylist?: {
            chromeDown?: string
            nextFocusDown?: number
            ref?: unknown
          }
          favorite?: { chromeDown?: string; nextFocusDown?: number }
        }
      | undefined

    expect(focus?.addToPlaylist?.nextFocusDown).toBe(77)
    expect(focus?.addToPlaylist?.chromeDown).toBe('addToPlaylist')
    expect(focus?.addToPlaylist?.ref).toEqual(expect.any(Function))
    expect(focus?.favorite?.nextFocusDown).toBe(77)
    expect(focus?.favorite?.chromeDown).toBe('favorite')
  })

  test('rides the queue pager column down with the history pull', async () => {
    const { geometry, morphSv, progressSv } = await renderFavorites({
      isQueueSurface: true,
      morphProgress: 1,
      pageHeight: 480,
      pagerProgress: 0.5,
      progress: 1,
      showPlaylist: true,
    })
    const compact = getQueueCompactSlots(geometry).favorites
    const full = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    morphSv.value = 1
    progressSv.value = 1
    const pose = lastPose()()

    expect(full.top + lastClipTop() + pose.transform[1].translateY).toBeCloseTo(
      compact.top + 240,
      6,
    )
  })

  test('leaves the queue viewport at history rest and clips the layer there', async () => {
    const { geometry, morphSv, progressSv } = await renderFavorites({
      isQueueSurface: true,
      morphProgress: 1,
      pageHeight: 480,
      pagerProgress: 1,
      progress: 1,
      showPlaylist: true,
    })
    const compact = getQueueCompactSlots(geometry).favorites
    const clipTop = getQueueCompactSlots(geometry).clipTop
    const full = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    morphSv.value = 1
    progressSv.value = 1
    const pose = lastPose()()
    const clip = (worklets[0] as unknown as () => { bottom?: number; top?: number })()
    const visualTop = full.top + (clip.top ?? 0) + pose.transform[1].translateY

    expect(visualTop).toBeCloseTo(compact.top + 480, 6)
    expect(visualTop).toBeGreaterThanOrEqual(clipTop + 480)
    expect(clip.top).toBe(clipTop)
    expect(clip.bottom).toBe(800 - clipTop - 480)
  })

  test('keeps the expand pose when a player collapse overlaps the queue-close flight', async () => {
    const base = await renderFavorites({
      isQueueSurface: false,
      morphProgress: 0,
      progress: 0,
    })
    const basePose = lastPose()()
    const baseMorph = base.morphSv

    const overlap = await renderFavorites({
      isQueueSurface: false,
      morphProgress: 0.5,
      progress: 0,
    })
    const overlapPose = lastPose()()

    expect(overlapPose).toEqual(basePose)
    expect(overlap.morphSv).not.toBe(baseMorph)
  })

  test('drops the viewport clip for the whole queue-close flight so the cluster flies visibly to the fullscreen slot', async () => {
    const { morphSv, progressSv } = await renderFavorites({
      isQueueSurface: true,
      morphProgress: 1,
      pageHeight: 480,
      progress: 1,
      showPlaylist: true,
    })
    const clipAt = () => (worklets[0] as unknown as () => { bottom: number; top: number })()
    const clipTop = getQueueCompactSlots(makeGeometry()).clipTop
    morphSv.value = 1
    progressSv.value = 1

    for (const q of [0.99, 0.7, 0.4, 0.02, 0]) {
      morphSv.value = q
      expect(clipAt()).toEqual({ bottom: 0, top: 0 })
    }

    morphSv.value = 1
    expect(clipAt()).toEqual({ bottom: 800 - clipTop - 480, top: clipTop })
  })

  test('has no visibility or position gap when the queue surface flag flips at the queue-close end', async () => {
    const surface = await renderFavorites({
      isQueueSurface: true,
      morphProgress: 0,
      progress: 1,
    })
    const surfaceClip = (worklets[0] as unknown as () => { bottom: number; top: number })()
    const surfacePose = lastPose()()

    const rest = await renderFavorites({
      isQueueSurface: false,
      morphProgress: 0,
      progress: 1,
    })
    const restClip = (worklets[0] as unknown as () => { bottom: number; top: number })()
    const restPose = lastPose()()

    expect(surfaceClip).toEqual(restClip)
    expect(surfaceClip).toEqual({ bottom: 0, top: 0 })
    expect(surfacePose).toEqual(restPose)
    expect(surface).toBeDefined()
    expect(rest).toBeDefined()
  })

  test.each([1440, 2560])(
    '%i: rests in window coordinates on the wide TrackInfoRow favorites slot and shifts with the queue panel',
    async windowWidth => {
      const windowHeight = 900
      mockWindowWidth = windowWidth
      mockWindowHeight = windowHeight
      try {
        const geometry: ExpandFlightGeometry = {
          ...makeGeometry(),
          contentWidthShared: makeMutable(windowWidth),
          fullScreenHeightShared: makeMutable(windowHeight),
          screenWidthShared: makeMutable(windowWidth),
        }
        const panelWidth = getWideQueuePanelWidth(windowWidth)
        await renderFavorites({
          geometry,
          isQueueSurface: true,
          morphProgress: 1,
          progress: 1,
          showPlaylist: true,
        })
        const pose = lastPose()()
        const middleAreaHeight = getFullscreenMiddleArea(
          { height: windowHeight, width: windowWidth },
          20,
          1,
        ).height
        const fit = getFullscreenArtworkFit({
          fontScale: 1,
          insetsLeft: 0,
          insetsRight: 0,
          insetsTop: 0,
          middleAreaHeight,
          wide: true,
          width: windowWidth,
        })
        const offsetX = getWidePlayerComposition(windowWidth).offsetX
        const full = getFullscreenFavoritesRect({
          fontScale: 1,
          fullScreenHeight: windowHeight,
          insetsLeft: 0,
          insetsRight: 0,
          insetsTop: 0,
          screenWidth: windowWidth,
          wide: true,
          wideBottomInset: 20,
        })
        const windowSlotLeft = fit.titleSlotLeft + fit.titleSlotWidth + offsetX
        const layer = screen.root?.queryAll(node => {
          const style = StyleSheet.flatten(node.props.style)

          return (
            style?.position === 'absolute' &&
            style?.left === full.left &&
            style?.top === full.top &&
            style?.width === full.width &&
            style?.height === full.height
          )
        })[0]

        expect(full.left).toBeCloseTo(windowSlotLeft, 6)
        expect(layer).toBeTruthy()
        expect(pose.opacity).toBe(1)
        expect(pose.transform[0].translateX).toBeCloseTo(-panelWidth / 2, 6)
        expect(pose.transform[1].translateY).toBe(0)
        expect(lastClipTop()).toBe(0)
      } finally {
        mockWindowWidth = 400
        mockWindowHeight = 800
      }
    },
  )
})
