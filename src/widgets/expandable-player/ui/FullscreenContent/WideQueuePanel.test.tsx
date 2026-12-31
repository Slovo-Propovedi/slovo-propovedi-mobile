import { render, screen } from '@testing-library/react-native'
import { createRef } from 'react'
import { StyleSheet, type ViewInstance, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useWideQueueSlideStyles } from '../../model/useWideQueueSlideStyles'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'
import { WideQueuePanel } from './WideQueuePanel'

jest.mock('../../model/useWideQueueSlideStyles', () => ({
  useWideQueueSlideStyles: jest.fn(),
}))
jest.mock('./PlaylistInlineView', () => ({ PlaylistInlineView: jest.fn(() => null) }))

const PANEL_WIDTH = 430
const PANEL_LEFT = 770
const COMPOSITION = { offsetX: 0, width: 1200 }
const PANEL_OPACITY = 0.5
const PANEL_STYLE = { opacity: PANEL_OPACITY } as unknown as AnimatedStyle<ViewStyle>
const INSETS = { left: 0, right: 0, top: 0 }

const SHARED = (value: number) => ({ value }) as unknown as SharedValue<number>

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

const BASE_HANDLERS: FullscreenHandlers = {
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

interface PanelOptions {
  handlers?: FullscreenHandlers
  isExpandedSettled?: boolean
  isMorphing?: boolean
  morphProgress?: SharedValue<number>
  scrollY?: SharedValue<number>
}

const renderPanel = ({
  handlers = BASE_HANDLERS,
  isExpandedSettled = false,
  isMorphing = false,
  morphProgress = SHARED(0),
  scrollY = SHARED(0),
}: PanelOptions = {}) =>
  render(
    <WideQueuePanel
      audio={AUDIO}
      blurhash={null}
      insets={INSETS}
      scrollY={scrollY}
      handlers={handlers}
      playlist={PLAYLIST}
      isMorphing={isMorphing}
      onAddToPlaylist={jest.fn()}
      morphProgress={morphProgress}
      isExpandedSettled={isExpandedSettled}
      sheetContainerRef={createRef<null | ViewInstance>()}
    />,
  )

const panelWrapper = () => {
  const root = screen.root
  if (!root) return undefined
  const matches = (node: typeof root) => {
    const style = StyleSheet.flatten(node.props.style as never)

    return style?.position === 'absolute' && style?.width === PANEL_WIDTH
  }

  return matches(root) ? root : root.queryAll(matches)[0]
}

describe('<WideQueuePanel>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(useWideQueueSlideStyles).mockReturnValue({
      composition: COMPOSITION,
      contentShiftStyle: undefined,
      panelLeft: PANEL_LEFT,
      panelWidth: PANEL_WIDTH,
      queuePanelStyle: PANEL_STYLE,
    })
  })

  test('renders nothing before the queue surface is mounted', async () => {
    await renderPanel()

    expect(PlaylistInlineView).not.toHaveBeenCalled()
    expect(screen.toJSON()).toBeNull()
  })

  test('mounts the panel once the expand flight settles', async () => {
    await renderPanel({ isExpandedSettled: true })

    expect(PlaylistInlineView).toHaveBeenCalledTimes(1)
  })

  test('stays mounted while the queue morph is in flight', async () => {
    await renderPanel({ handlers: { ...BASE_HANDLERS, showPlaylist: true }, isMorphing: true })

    expect(PlaylistInlineView).toHaveBeenCalledTimes(1)
  })

  test('renders the inline playlist view as the wide variant', async () => {
    const morphProgress = SHARED(0.5)
    const scrollY = SHARED(10)

    await renderPanel({
      handlers: { ...BASE_HANDLERS, showPlaylist: true },
      isExpandedSettled: true,
      morphProgress,
      scrollY,
    })

    expect(jest.mocked(PlaylistInlineView).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        audio: AUDIO,
        isMorphing: false,
        isOpen: true,
        isWide: true,
        morphProgress,
        playlist: PLAYLIST,
        scrollY,
      }),
    )
  })

  test('applies the wide reveal style to the panel', async () => {
    await renderPanel({ isExpandedSettled: true })
    const wrapper = panelWrapper()

    expect(wrapper).toBeTruthy()
    expect(StyleSheet.flatten(wrapper?.props.style as never).opacity).toBe(PANEL_OPACITY)
  })

  test('stays invisible on mount until the reveal style attaches', async () => {
    jest.mocked(useWideQueueSlideStyles).mockReturnValue({
      composition: COMPOSITION,
      contentShiftStyle: undefined,
      panelLeft: PANEL_LEFT,
      panelWidth: PANEL_WIDTH,
      queuePanelStyle: undefined,
    })

    await renderPanel({ isExpandedSettled: true })
    const wrapper = panelWrapper()

    expect(StyleSheet.flatten(wrapper?.props.style as never).opacity).toBe(0)
  })

  test('anchors the panel to the composition right edge instead of the window right edge', async () => {
    await renderPanel({ isExpandedSettled: true })
    const style = StyleSheet.flatten(panelWrapper()?.props.style as never)

    expect(style?.left).toBe(PANEL_LEFT)
    expect(style?.right).toBeUndefined()
  })

  test('marks the closed panel aria-hidden and out of touches', async () => {
    await renderPanel({ isExpandedSettled: true })
    const wrapper = panelWrapper()

    expect(wrapper?.props['aria-hidden']).toBe(true)
    expect(wrapper?.props.pointerEvents).toBe('none')
  })

  test('blocks touches on the open panel while the morph is in flight', async () => {
    await renderPanel({
      handlers: { ...BASE_HANDLERS, showPlaylist: true },
      isExpandedSettled: true,
      isMorphing: true,
    })
    const wrapper = panelWrapper()

    expect(wrapper?.props['aria-hidden']).toBe(false)
    expect(wrapper?.props.pointerEvents).toBe('none')
  })

  test('leaves the settled open panel interactive', async () => {
    await renderPanel({
      handlers: { ...BASE_HANDLERS, showPlaylist: true },
      isExpandedSettled: true,
    })
    const wrapper = panelWrapper()

    expect(wrapper?.props['aria-hidden']).toBe(false)
    expect(wrapper?.props.pointerEvents).toBe('auto')
  })
})
