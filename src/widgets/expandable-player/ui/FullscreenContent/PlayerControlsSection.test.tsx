import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS, LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerControlsSection } from './PlayerControlsSection'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('shared/ui', () => ({ MovingText: () => null }))
// PlayerActionsRow pulls the player entity graph (expo-audio) through the repeat
// toggle; this suite only asserts the controls-section layout contract, so the
// repeat toggle is stubbed while the synthetic-playlist predicate stays real.
jest.mock('entities/player', () => ({
  isSyntheticPlaylist: jest.requireActual('entities/player/lib/isSyntheticPlaylist')
    .isSyntheticPlaylist,
  PlayerRepeatToggle: () => null,
}))
jest.mock('./BoundaryHint', () => ({ BoundaryHint: () => null }))
jest.mock('./FullscreenDownloadProgressBar', () => ({
  FullscreenDownloadProgressBar: () => null,
}))
jest.mock('./PlayerControlsRow', () => ({ PlayerControlsRow: () => null }))
jest.mock('./PlayerMenuAnchor', () => ({ PlayerMenuAnchor: () => null }))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const SYNTHETIC_PLAYLIST: PlaylistData = {
  artwork: null,
  id: AUDIO.id,
  sermons: [AUDIO],
  title: AUDIO.title,
}

const renderSection = (
  insets: { left: number; right: number },
  playlist: PlaylistData = PLAYLIST,
) =>
  renderWithProviders(
    <PlayerControlsSection
      position={0}
      audio={AUDIO}
      duration={1000}
      insets={insets}
      isCached={false}
      showMenu={false}
      seekTo={jest.fn()}
      playlist={playlist}
      visualState='cloud'
      stopSeek={jest.fn()}
      startSeek={jest.fn()}
      setShowMenu={jest.fn()}
      onShowDetails={jest.fn()}
      onToggleCache={jest.fn()}
      onOpenPlaylist={jest.fn()}
      onOpenSoundSettings={jest.fn()}
      styles={createStyles(LightTheme)}
    />,
  )

describe('<PlayerControlsSection> lateral safe-area insets', () => {
  test('offsets the controls container by the lateral safe-area insets', async () => {
    const insets = { left: 12, right: 20 }

    await renderSection(insets)

    const expectedLeft = INDENTS.medium + insets.left
    const anchoredNode = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.paddingLeft === expectedLeft,
    )[0]

    expect(anchoredNode).toBeTruthy()
  })
})

describe('<PlayerControlsSection> playlist button', () => {
  const insets = { left: 0, right: 0 }

  test('disables the button for the synthetic single-sermon context', async () => {
    const { getByRole } = await renderSection(insets, SYNTHETIC_PLAYLIST)

    expect(getByRole('button', { name: 'Открыть плейлист' })).toBeDisabled()
  })

  test('keeps the button enabled for a real playlist', async () => {
    const { getByRole } = await renderSection(insets, PLAYLIST)

    expect(getByRole('button', { name: 'Открыть плейлист' })).not.toBeDisabled()
  })
})
