import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { SermonPlaylistPicker } from './SermonPlaylistPicker'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const TITLE = 'Выберите плейлист'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const CLOSE_LABEL = 'Закрыть'
const WRAPPER_MARKER = 'wrapped-dialog'
const PLAYLIST: PlaylistData = { artwork: null, id: 'playlist-1', sermons: [], title: 'Плейлист' }

const renderPicker = async ({
  containerWrapper,
  onClose = jest.fn(),
  onSelectWithoutPlaylist = jest.fn(),
  playlists = [PLAYLIST],
}: {
  containerWrapper?: (dialog: ReactElement) => ReactElement
  onClose?: () => void
  onSelectWithoutPlaylist?: () => void
  playlists?: PlaylistData[]
} = {}) =>
  renderWithProviders(
    <SermonPlaylistPicker
      visible
      onClose={onClose}
      onSelect={jest.fn()}
      playlists={playlists}
      containerWrapper={containerWrapper}
      onSelectWithoutPlaylist={onSelectWithoutPlaylist}
    />,
  )

describe('<SermonPlaylistPicker>', () => {
  test('renders the dialog bare without a wrapper', async () => {
    await renderPicker()

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('renders the without-playlist row above the playlists', async () => {
    const { getAllByRole } = await renderPicker()

    const buttons = getAllByRole('button').filter(
      button => button.props.accessibilityLabel !== CLOSE_LABEL,
    )
    expect(buttons[0]).toHaveTextContent(WITHOUT_PLAYLIST_TEXT, { exact: false })
    expect(buttons[1]).toHaveTextContent(PLAYLIST.title, { exact: false })
  })

  test('pressing the without-playlist row calls its handler', async () => {
    const onSelectWithoutPlaylist = jest.fn()
    const { getAllByRole } = await renderPicker({ onSelectWithoutPlaylist })

    fireEvent.press(
      getAllByRole('button').filter(button => button.props.accessibilityLabel !== CLOSE_LABEL)[0],
    )

    expect(onSelectWithoutPlaylist).toHaveBeenCalledTimes(1)
  })

  test('renders a close X that closes the picker', async () => {
    const onClose = jest.fn()
    await renderPicker({ onClose })

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('wraps the dialog with the page-owned container wrapper', async () => {
    const containerWrapper = jest.fn((dialog: ReactElement) => (
      <View>
        <Text>{WRAPPER_MARKER}</Text>
        {dialog}
      </View>
    ))

    await renderPicker({ containerWrapper })

    expect(containerWrapper).toHaveBeenCalledTimes(1)
    expect(screen.getByText(WRAPPER_MARKER)).toBeTruthy()
    expect(screen.getByText(TITLE)).toBeTruthy()
  })
})

describe('<SermonPlaylistPicker> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves picker rows inside the sheet chain and skips the list on Tab', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const sheetMenuNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }
    const secondPlaylist: PlaylistData = { ...PLAYLIST, id: 'playlist-2', title: 'Второй' }

    await renderWithProviders(
      <>
        <SermonPlaylistPicker
          visible
          onClose={jest.fn()}
          onSelect={jest.fn()}
          onSelectWithoutPlaylist={jest.fn()}
          playlists={[PLAYLIST, secondPlaylist]}
        />
        <FocusChainProbe slot='sheetMenu' node={sheetMenuNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Второй').props.style,
    )?.backgroundColor

    expect(findRowedElement(WITHOUT_PLAYLIST_TEXT).props.tabIndex).toBe(0)
    expect(findRowedElement('Второй').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement(WITHOUT_PLAYLIST_TEXT).props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement(WITHOUT_PLAYLIST_TEXT).props.style)?.backgroundColor,
    ).not.toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement(PLAYLIST.title).props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(sheetMenuNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Второй').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement(WITHOUT_PLAYLIST_TEXT).props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement(WITHOUT_PLAYLIST_TEXT).props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement(WITHOUT_PLAYLIST_TEXT).props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement(WITHOUT_PLAYLIST_TEXT).props.tabIndex).toBe(0)
      expect(findRowedElement('Второй').props.tabIndex).toBe(-1)
      expect(
        StyleSheet.flatten(findRowedElement(WITHOUT_PLAYLIST_TEXT).props.style)?.backgroundColor,
      ).toBe(baseBackground)
    } finally {
      env.restore()
    }
  })
})
