import { fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { hapticLight } from 'shared/lib/haptics'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { createStyles } from '../ExpandablePlayer/styles'
import { ExpandStagingContext } from './expandStagingContext'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

let mockWindowWidth = 400
let mockWindowHeight = 800
let mockBottomPadding = 12

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => mockBottomPadding,
}))

jest.mock('shared/lib/haptics', () => ({ hapticLight: jest.fn() }))

jest.mock('shared/ui', () => ({
  ...jest.requireActual('shared/ui'),
  CoverImage: jest.fn(() => null),
  createGlassStyles: jest.requireActual('shared/ui/glass/glass').createGlassStyles,
}))

// The details overlay is not under test and pulls the player entity graph
// (expo-audio) through its description component.
jest.mock('./DetailsOverlay', () => ({ DetailsOverlay: () => null }))

// Edge seek zones own their gesture setup; not part of this cover contract.
jest.mock('./PlayerEdgeSeekZones', () => ({ PlayerEdgeSeekZones: () => null }))

const { CoverImage } = jest.requireMock('shared/ui') as {
  CoverImage: jest.Mock
}

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: 'https://example.com/cover.jpg',
  artworkBlurhash: 'LKO2?wKcjK',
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

const baseProps = {
  audio: AUDIO,
  insets: { left: 0, right: 0, top: 0 },
  onCloseDetails: jest.fn(),
  onTogglePlay: jest.fn(),
  progress: makeMutable(1),
  showDetails: false,
  startSeek: jest.fn(),
  stopSeek: jest.fn(),
  styles: createStyles(LightTheme),
  tapSeek: jest.fn(),
}

const renderMiddleArea = (props = baseProps, geometry = makeGeometry()) =>
  renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <PlayerMiddleArea {...props} />
    </ExpandFlightProvider>,
  )

const PLAYER_MIDDLE_AREA_TAP = 'player-middle-area-tap'
const START = { pageX: 100, pageY: 300 }
const mockedHapticLight = jest.mocked(hapticLight)

beforeEach(() => {
  mockWindowWidth = 400
  mockWindowHeight = 800
  mockBottomPadding = 12
})

describe('<PlayerMiddleArea> tap-to-toggle', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('swallows a press whose pointer drifted with a swipe', async () => {
    const onTogglePlay = jest.fn()
    const { getByTestId } = await renderMiddleArea({ ...baseProps, onTogglePlay })
    const surface = getByTestId(PLAYER_MIDDLE_AREA_TAP)

    await fireEvent(surface, 'pressIn', { nativeEvent: START })
    await fireEvent(surface, 'press', { nativeEvent: { pageX: 100, pageY: 400 } })

    expect(onTogglePlay).not.toHaveBeenCalled()
    expect(mockedHapticLight).not.toHaveBeenCalled()
  })

  test('toggles playback and haptics on a completed tap', async () => {
    const onTogglePlay = jest.fn()
    const { getByTestId } = await renderMiddleArea({ ...baseProps, onTogglePlay })
    const surface = getByTestId(PLAYER_MIDDLE_AREA_TAP)

    await fireEvent(surface, 'pressIn', { nativeEvent: START })
    await fireEvent(surface, 'press', { nativeEvent: START })

    expect(onTogglePlay).toHaveBeenCalledTimes(1)
    expect(mockedHapticLight).toHaveBeenCalledTimes(1)
  })

  test('keeps the invisible tap surface out of D-pad and keyboard focus', async () => {
    await renderMiddleArea()
    const surface = screen.getByTestId(PLAYER_MIDDLE_AREA_TAP)

    expect(surface.props.focusable).toBe(false)
  })
})

describe('<PlayerMiddleArea> staged inert', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  const renderStaged = async (isSettled: boolean) => {
    const progress = makeMutable(0)

    return renderWithProviders(
      <ExpandFlightProvider value={makeGeometry()}>
        <ExpandStagingContext.Provider value={{ isSettled, progress, reducedMotion: false }}>
          <PlayerMiddleArea {...baseProps} />
        </ExpandStagingContext.Provider>
      </ExpandFlightProvider>,
    )
  }

  const inertNodes = () => screen.root?.queryAll(node => node.props.inert === true) ?? []

  test('is inert on web while the expand flight is not settled, so it cannot intercept pill taps', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderStaged(false)

      expect(inertNodes().length).toBeGreaterThan(0)
    } finally {
      restore.restore()
    }
  })

  test('releases inert once the flight settles', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderStaged(true)

      expect(inertNodes()).toHaveLength(0)
    } finally {
      restore.restore()
    }
  })
})

describe('<PlayerMiddleArea> square cover', () => {
  beforeEach(() => {
    CoverImage.mockClear()
    mockWindowWidth = 400
    mockWindowHeight = 800
    mockBottomPadding = 12
  })

  test('never renders its own cover; the shared layer owns the artwork at rest', async () => {
    await renderMiddleArea()

    expect(CoverImage).not.toHaveBeenCalled()
  })

  test('reserves the side-by-side cover placeholder left of the title block in landscape (never hidden)', async () => {
    mockWindowWidth = 844
    mockWindowHeight = 390
    await renderMiddleArea()

    const placeholder = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.aspectRatio === 1 && style?.borderRadius === RADIUSES.slider
    })[0]
    const placeholderStyle = StyleSheet.flatten(placeholder?.props.style)
    const middle = getFullscreenMiddleArea(
      { height: mockWindowHeight, width: mockWindowWidth },
      mockBottomPadding,
      1,
    )
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: baseProps.insets.left,
      insetsRight: baseProps.insets.right,
      insetsTop: baseProps.insets.top,
      middleAreaHeight: middle.height,
      width: mockWindowWidth,
    })

    expect(fit.layout).toBe('side')
    expect(fit.size).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
    expect(Number(placeholderStyle?.width)).toBeCloseTo(fit.size, 5)
    expect(Number(placeholderStyle?.height)).toBeCloseTo(fit.size, 5)
    expect(Number(placeholderStyle?.left)).toBeCloseTo(fit.left, 5)
    expect(Number(placeholderStyle?.top)).toBeCloseTo(fit.top, 5)
  })

  test('keeps the portrait placeholder top-centred between the header zone and the title clearance', async () => {
    mockWindowWidth = 400
    mockWindowHeight = 800
    await renderMiddleArea()

    const placeholder = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.aspectRatio === 1 && style?.borderRadius === RADIUSES.slider
    })[0]
    const placeholderStyle = StyleSheet.flatten(placeholder?.props.style)
    const middle = getFullscreenMiddleArea(
      { height: mockWindowHeight, width: mockWindowWidth },
      mockBottomPadding,
      1,
    )
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: baseProps.insets.left,
      insetsRight: baseProps.insets.right,
      insetsTop: baseProps.insets.top,
      middleAreaHeight: middle.height,
      width: mockWindowWidth,
    })

    expect(fit.layout).toBe('top')
    expect(Number(placeholderStyle?.width)).toBeCloseTo(fit.size, 5)
    expect(Number(placeholderStyle?.left)).toBeCloseTo(fit.left, 5)
    expect(Number(placeholderStyle?.top)).toBeCloseTo(fit.top, 5)
  })
})

describe('<PlayerMiddleArea> cover slot compensation', () => {
  const placeholder = () =>
    screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.aspectRatio === 1 && style?.borderRadius === RADIUSES.slider
    })[0]

  test.each([0, 0.25, 0.5, 0.75, 1])(
    'centers the per-axis inverse scale on the placeholder at p=%p',
    async progressValue => {
      const geometry = makeGeometry()
      const progress = makeMutable(progressValue)
      await renderMiddleArea({ ...baseProps, progress }, geometry)

      const style = StyleSheet.flatten(placeholder()?.props.style)
      const transform = style?.transform as Array<Record<string, number>>
      const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progressValue, geometry)

      expect(style?.transformOrigin).toBeUndefined()
      expect(transform.find(entry => 'scaleX' in entry)?.scaleX).toBeCloseTo(1 / scaleX, 6)
      expect(transform.find(entry => 'scaleY' in entry)?.scaleY).toBeCloseTo(1 / scaleY, 6)
    },
  )
})
