import { screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { useWideQueueSlideStyles } from '../../model/useWideQueueSlideStyles'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenMainArea } from './FullscreenMainArea'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

jest.mock('../../model/useWideQueueSlideStyles', () => ({
  useWideQueueSlideStyles: jest.fn(),
}))
jest.mock('./PlayerMiddleArea', () => ({ PlayerMiddleArea: jest.fn(() => null) }))
jest.mock('./PlaylistInlineView', () => ({ PlaylistInlineView: jest.fn(() => null) }))

const SHIFT_TRANSFORM = [{ translateX: -123 }]
const SHIFT_STYLE = { transform: SHIFT_TRANSFORM } as unknown as AnimatedStyle<ViewStyle>

const COMPOSITION = { offsetX: 37, width: 1366 }

jest.mocked(useWideQueueSlideStyles).mockImplementation(({ isWide }) => ({
  composition: COMPOSITION,
  contentShiftStyle: isWide ? SHIFT_STYLE : undefined,
  panelLeft: 679,
  panelWidth: 430,
  queuePanelStyle: undefined,
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  cover: { bottomColor: null, primaryColor: '#445566' },
  id: 'playlist-1',
  sermons: [AUDIO],
  title: 'Плейлист',
}

const SHARED = (value: number) => ({ value }) as unknown as SharedValue<number>

const HANDLERS: FullscreenHandlers = {
  audio: AUDIO,
  duration: 1000,
  handleCollapse: jest.fn(),
  handleOpenPlaylist: jest.fn(),
  handleToggleCache: jest.fn(),
  handleTogglePlay: jest.fn(),
  isCached: false,
  isQueued: false,
  playlist: PLAYLIST,
  position: 0,
  seekTo: jest.fn(),
  setShowDetails: jest.fn(),
  setShowMenu: jest.fn(),
  setShowPlaylist: jest.fn(),
  setShowSoundSettings: jest.fn(),
  showDetails: false,
  showMenu: false,
  showPlaylist: false,
  showSoundSettings: false,
  startSeek: jest.fn(),
  stopSeek: jest.fn(),
  tapSeek: jest.fn(),
  visualState: 'cloud',
}

interface AreaOptions {
  coverStyle?: AnimatedStyle<ViewStyle>
  handlers?: FullscreenHandlers
  isExpandedSettled?: boolean
  isMorphing?: boolean
  isWide?: boolean
  morphProgress?: SharedValue<number>
  scrollY?: SharedValue<number>
  showCover?: boolean
}

const renderArea = ({
  coverStyle,
  handlers = HANDLERS,
  isExpandedSettled = false,
  isMorphing = false,
  isWide = false,
  morphProgress = SHARED(1),
  scrollY = SHARED(0),
  showCover = true,
}: AreaOptions = {}) =>
  renderWithProviders(
    <FullscreenMainArea
      audio={AUDIO}
      blurhash={null}
      isWide={isWide}
      scrollY={scrollY}
      handlers={handlers}
      playlist={PLAYLIST}
      progress={SHARED(1)}
      showCover={showCover}
      coverStyle={coverStyle}
      isMorphing={isMorphing}
      morphProgress={morphProgress}
      styles={createStyles(LightTheme)}
      isExpandedSettled={isExpandedSettled}
      insets={{ left: 0, right: 0, top: 0 }}
    />,
  )

const surfaces = () =>
  screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.position === 'absolute') ?? []

describe('<FullscreenMainArea> cover derivation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('honours the threaded showCover instead of recomputing it', async () => {
    await renderArea({ showCover: false })

    expect(PlayerMiddleArea).not.toHaveBeenCalled()
    expect(PlaylistInlineView).not.toHaveBeenCalled()
  })

  test('renders the cover when showCover is set', async () => {
    await renderArea()

    expect(PlayerMiddleArea).toHaveBeenCalledTimes(1)
  })

  test('frames the shifted cover inside the centered wide composition', async () => {
    await renderArea({ isWide: true })
    const shifted = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.transform === SHIFT_TRANSFORM,
    )[0]
    const style = StyleSheet.flatten(shifted?.props.style)

    expect(style).toMatchObject({
      left: COMPOSITION.offsetX,
      width: COMPOSITION.width,
    })
  })

  test('keeps the narrow cover full-bleed without a composition frame', async () => {
    await renderArea()
    const framed = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.width === COMPOSITION.width,
    )

    expect(framed).toHaveLength(0)
  })
})

describe('<FullscreenMainArea> queue surface gating', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders both the cover and the inline queue while the morph is in flight', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })

    expect(PlayerMiddleArea).toHaveBeenCalledTimes(1)
    expect(PlaylistInlineView).toHaveBeenCalledTimes(1)
  })

  test('renders the inline playlist view instead of the artwork when the queue is open', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, showCover: false })

    expect(PlaylistInlineView).toHaveBeenCalledTimes(1)
    expect(PlayerMiddleArea).not.toHaveBeenCalled()
  })

  test('pre-mounts the queue surface once the expand flight has settled', async () => {
    await renderArea({ isExpandedSettled: true, showCover: true })

    expect(PlaylistInlineView).toHaveBeenCalledTimes(1)
  })

  test('keeps the pre-mounted queue surface out of touches while it is closed', async () => {
    await renderArea({ isExpandedSettled: true, showCover: true })
    const hidden = surfaces().filter(node => node.props.pointerEvents === 'none')

    expect(hidden.length).toBeGreaterThanOrEqual(1)
  })

  test('blocks pointer events on both surfaces during the morph', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })
    const blocked = surfaces().filter(node => node.props.pointerEvents === 'none')

    expect(blocked.length).toBeGreaterThanOrEqual(2)
  })

  test('marks a collapsing queue aria-hidden so it leaves the cycle', async () => {
    const { container } = await renderArea({
      handlers: { ...HANDLERS, showPlaylist: false },
      isMorphing: true,
      showCover: true,
    })

    expect(PlaylistInlineView).toHaveBeenCalled()
    expect(container.queryAll(node => node.props['aria-hidden'] === true).length).toBeGreaterThan(0)
  })

  test('keeps the shown queue surface out of the hidden pose', async () => {
    const { container } = await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      showCover: false,
    })

    expect(PlaylistInlineView).toHaveBeenCalled()
    expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(0)
  })
})

describe('<FullscreenMainArea> wide layout', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('keeps only the cover branch and skips the inline queue on wide', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isExpandedSettled: true,
      isWide: true,
    })

    expect(PlayerMiddleArea).toHaveBeenCalledTimes(1)
    expect(PlaylistInlineView).not.toHaveBeenCalled()
  })

  test('shifts the cover content with the wide slide style', async () => {
    const { container } = await renderArea({ isWide: true })
    const shifted = container.queryAll(
      node =>
        JSON.stringify(StyleSheet.flatten(node.props.style as never)?.transform) ===
        JSON.stringify(SHIFT_TRANSFORM),
    )

    expect(shifted.length).toBeGreaterThanOrEqual(1)
  })

  test('keeps the cover interactive while the queue is open on wide', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isWide: true,
    })
    const blocked = surfaces().filter(node => node.props.pointerEvents === 'none')

    expect(blocked).toHaveLength(0)
  })

  test('threads the wide flag and morph progress into the slide styles hook', async () => {
    const morphProgress = SHARED(1)

    await renderArea({ isWide: true, morphProgress })

    expect(useWideQueueSlideStyles).toHaveBeenCalledWith({ isWide: true, morphProgress })
  })
})
