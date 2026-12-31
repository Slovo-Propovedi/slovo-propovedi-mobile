import { screen } from '@testing-library/react-native'
import { StyleSheet, View } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { LightTheme, RADIUSES } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getWidePlayerComposition } from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { getExpandArtworkFlightFromChannels } from '../ExpandablePlayer/getExpandArtworkFlightFromChannels'
import { PersistentCover } from '../ExpandablePlayer/PersistentCover'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

const BOTTOM_PADDING = 12
const TAB_BAR_HEIGHT = 98
let mockWindowHeight = 800
let mockWindowWidth = 400

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => BOTTOM_PADDING,
  useNativeFrameInsets: () => null,
  useNativeWindowFrame: () => null,
}))

jest.mock('shared/lib/haptics', () => ({ hapticLight: jest.fn() }))

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View: MockView } = jest.requireActual('react-native')

  return {
    ...actual,
    CoverImage: (props: { uri?: string }) => (
      <MockView accessibilityLabel={props.uri} testID='persistent-cover-artwork' />
    ),
  }
})

jest.mock('./DetailsOverlay', () => ({ DetailsOverlay: () => null }))
jest.mock('./PlayerEdgeSeekZones', () => ({ PlayerEdgeSeekZones: () => null }))
jest.mock('../../lib/useMiniPillShiftTranslateY', () => ({
  useMiniPillShiftTranslateY: () => ({ value: 0 }),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: 'https://example.com/cover.jpg',
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const makeGeometry = (width: number, height: number): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(width),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(height),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(width),
  tabBarHeightShared: makeMutable(TAB_BAR_HEIGHT),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(BOTTOM_PADDING),
})

const renderArrangement = async (width: number, height: number) => {
  mockWindowWidth = width
  mockWindowHeight = height
  const geometry = makeGeometry(width, height)
  const progress = makeMutable(1)
  const isWide = getIsWideLayoutSync(width, height)
  const composition = getWidePlayerComposition(width)
  const offsetX = isWide ? composition.offsetX : 0

  await renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <PersistentCover
        audio={AUDIO}
        blurhash={null}
        progress={progress}
        tabBarHeight={TAB_BAR_HEIGHT}
      />
      {/* Real DOM: the cover slot lives in FullscreenMainArea's composition-relative frame. */}
      <View
        style={
          isWide
            ? { bottom: 0, left: offsetX, position: 'absolute', top: 0, width: composition.width }
            : undefined
        }
      >
        <PlayerMiddleArea
          audio={AUDIO}
          isWide={isWide}
          progress={progress}
          showDetails={false}
          tapSeek={jest.fn()}
          stopSeek={jest.fn()}
          startSeek={jest.fn()}
          onTogglePlay={jest.fn()}
          onCloseDetails={jest.fn()}
          styles={createStyles(LightTheme)}
          insets={{ left: 0, right: 0, top: 0 }}
        />
      </View>
    </ExpandFlightProvider>,
  )

  return { geometry, isWide, offsetX }
}

const coverLayerStyle = () =>
  StyleSheet.flatten(
    screen.root?.queryAll(node => node.props.testID === 'persistent-cover-artwork')[0]?.parent
      ?.props.style,
  )

const placeholderStyle = () =>
  StyleSheet.flatten(
    screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.aspectRatio === 1 && style?.borderRadius === RADIUSES.slider
    })[0]?.props.style,
  )

const rectOf = (style: Record<string, unknown>) => ({
  height: Number(style.height),
  left: Number(style.left),
  top: Number(style.top),
  width: Number(style.width),
})

describe('fullscreen artwork frame — placeholder and persistent cover agree', () => {
  test.each([
    { expectedLayout: 'side', height: 390, width: 844 },
    { expectedLayout: 'top', height: 800, width: 400 },
    { expectedLayout: 'top', height: 1200, width: 1440 },
    { expectedLayout: 'top', height: 1200, width: 2560 },
  ])(
    '$width×$height: placeholder slot in window space == persistent cover posed rect at p=1 ($expectedLayout)',
    async ({ expectedLayout, height, width }) => {
      const { geometry, isWide, offsetX } = await renderArrangement(width, height)
      const slot = rectOf(placeholderStyle())
      const cover = rectOf(coverLayerStyle())
      const middle = getFullscreenMiddleArea({ height, width }, BOTTOM_PADDING, 1)
      const fit = getFullscreenArtworkFit({
        fontScale: 1,
        insetsLeft: 0,
        insetsRight: 0,
        insetsTop: 0,
        middleAreaHeight: middle.height,
        wide: isWide,
        width,
      })
      const flight = getExpandArtworkFlightFromChannels(geometry)
      // The slot is composition-local inside the wide composition frame;
      // persistent layers paint in window coordinates.
      const windowSlot = { ...slot, left: slot.left + offsetX }

      expect(fit.layout).toBe(expectedLayout)
      expect(slot.width).toBeGreaterThan(0)
      expect(slot).toEqual({ height: fit.size, left: fit.left, top: fit.top, width: fit.size })
      expect(cover).toEqual(windowSlot)
      expect(flight.fullSize).toBe(slot.width)
      expect(flight.endCenterX).toBeCloseTo(windowSlot.left + slot.width / 2, 6)
      expect(flight.endCenterY).toBeCloseTo(windowSlot.top + slot.height / 2, 6)
    },
  )
})
