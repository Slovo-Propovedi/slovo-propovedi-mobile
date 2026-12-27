import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { FONT_SIZES } from 'shared/ui/theme'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { PersistentTitleBlock } from './PersistentTitleBlock'

interface MovingTextCapture {
  autoStart?: boolean
  contentStyle?: unknown
  fadeEdge?: boolean
  followCycle?: { publishCycle?: unknown }
  publishCycle?: unknown
  style?: unknown
  text: string
  viewportWidth?: { value: number }
}

const mockState = {
  mountCount: 0,
  props: [] as MovingTextCapture[],
}

const mockCycle = { leaderOverflows: { value: false } }

jest.mock('shared/ui', () => {
  const { Text } = jest.requireActual('react-native')
  const React = jest.requireActual('react')

  return {
    MovingText: (props: MovingTextCapture) => {
      React.useEffect(() => {
        mockState.mountCount += 1
      }, [])

      mockState.props.push(props)

      return <Text style={props.style}>{props.text}</Text>
    },
    useMarqueeCycle: () => mockCycle,
  }
})

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  APP_MAX_CONTENT_WIDTH: undefined,
  useBarBottomPadding: () => 20,
  useLayoutBaseWidth: () => 400,
  useOrientationInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}))

jest.mock('shared/lib/tv', () => ({
  ...jest.requireActual('shared/lib/tv'),
  useNonTouchPlatform: () => false,
}))

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 800, width: 400 }),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  book: 'Бытие',
  chapter: 1,
  id: 'sermon-1',
  title: 'Первая проповедь',
  verse: 5,
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Тестовая серия',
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

const renderTitle = async (
  progressValue: number,
  accessible = true,
): Promise<{
  geometry: ExpandFlightGeometry
  progress: SharedValue<number>
  rerender: (value: number) => Promise<void>
}> => {
  const geometry = makeGeometry()
  const progress = makeMutable(progressValue)

  const render = (isAccessible: boolean) => (
    <ExpandFlightProvider value={geometry}>
      <PersistentTitleBlock
        audio={AUDIO}
        playlist={PLAYLIST}
        progress={progress}
        accessible={isAccessible}
      />
    </ExpandFlightProvider>
  )

  const { rerender } = await renderWithProviders(render(accessible))

  return {
    geometry,
    progress,
    rerender: async value => {
      progress.value = value
      await rerender(render(accessible))
    },
  }
}

describe('<PersistentTitleBlock>', () => {
  beforeEach(() => {
    mockState.mountCount = 0
    mockState.props.length = 0
  })

  test('renders the fullscreen TrackInfoRow text content in one block', async () => {
    await renderTitle(0)

    expect(mockState.props.map(props => props.text)).toEqual([AUDIO.title, 'Бытие 1:5'])
    expect(StyleSheet.flatten(mockState.props[0]?.style as never)?.fontSize).toBe(FONT_SIZES.xxl)
    expect(StyleSheet.flatten(mockState.props[1]?.style as never)?.fontSize).toBe(FONT_SIZES.xxl)
  })

  test('keeps a single mounted title block across the flight', async () => {
    const { rerender } = await renderTitle(0)

    expect(mockState.mountCount).toBe(2)
    await rerender(0.4)
    await rerender(0.8)
    await rerender(1)
    expect(mockState.mountCount).toBe(2)
  })

  test('preserves the marquee wiring at rest with the mini overflow viewport', async () => {
    await renderTitle(0)

    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const title = mockState.props.find(props => props.text === AUDIO.title)
    const subtitle = mockState.props.find(props => props.text === 'Бытие 1:5')

    expect(title).toMatchObject({ autoStart: true, fadeEdge: true })
    expect(title?.viewportWidth?.value).toBe(getTitleMarqueeViewportWidth(0, flight))
    expect(title?.contentStyle).toBeDefined()
    expect(subtitle).toMatchObject({ fadeEdge: true })
    expect(subtitle?.autoStart).toBeUndefined()
    expect(subtitle?.followCycle).toBe(title?.publishCycle)
  })

  test('keeps the title readable by assistive tech when active', async () => {
    await renderTitle(1)

    expect(mockState.props.some(props => props.text === AUDIO.title)).toBe(true)
    expect(mockState.props.some(props => props.text === 'Бытие 1:5')).toBe(true)
  })
})

describe('<PersistentTitleBlock> local pose', () => {
  test.each([0, 0.25, 0.5, 0.75, 0.9, 1])(
    'composes the per-axis local pose into the container transform at p=%p',
    async progressValue => {
      const { geometry } = await renderTitle(progressValue)
      const nodes =
        screen.root?.queryAll(node =>
          Array.isArray(StyleSheet.flatten(node.props.style)?.transform),
        ) ?? []
      const clip = nodes.find(
        node => StyleSheet.flatten(node.props.style)?.transformOrigin === 'left top',
      )
      const outer = nodes.find(node => node !== clip)
      const flight = getExpandTitleFlightFromChannels(geometry)
      const pose = getLocalExpandTitlePose(progressValue, flight, geometry)
      const outerTransform = StyleSheet.flatten(outer?.props.style)?.transform as Array<
        Record<string, number>
      >
      const clipTransform = StyleSheet.flatten(clip?.props.style)?.transform as Array<
        Record<string, number>
      >

      expect(outerTransform[0].translateX).toBeCloseTo(pose.translateX, 6)
      expect(outerTransform[1].translateY).toBeCloseTo(pose.translateY, 6)
      expect(clipTransform[0].scaleX).toBeCloseTo(pose.clipScaleX, 6)
      expect(clipTransform[1].scaleY).toBeCloseTo(pose.clipScaleY, 6)
    },
  )
})
