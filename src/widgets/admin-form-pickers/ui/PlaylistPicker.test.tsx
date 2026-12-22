import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { playlistsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { usePlaylistSearch } from '../lib/usePlaylistSearch'
import { PlaylistPicker } from './PlaylistPicker'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))
jest.mock('../lib/usePlaylistSearch', () => ({ usePlaylistSearch: jest.fn() }))

const mockUsePlaylistSearch = usePlaylistSearch as jest.MockedFunction<typeof usePlaylistSearch>

const buildPlaylists = () => {
  const response = playlistsMocks.getPlaylistControllerFindAllResponseMock()
  const source = response.playlists[0]
  if (!source) throw new Error('playlist mock must carry a playlist')

  return [
    { ...source, id: 'p1', title: 'Плейлист 1' },
    { ...source, id: 'p2', title: 'Плейлист 2' },
  ]
}

describe('<PlaylistPicker> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockUsePlaylistSearch.mockReturnValue({
      isError: false,
      isLoading: false,
      isSearchActive: false,
      playlists: buildPlaylists(),
    })
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves checkbox rows inside the sheet chain and skips the list on Tab', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const sheetMenuNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    await renderWithProviders(
      <>
        <PlaylistPicker selectedIds={[]} onToggle={jest.fn()} />
        <FocusChainProbe slot='sheetMenu' node={sheetMenuNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Плейлист 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement('Плейлист 1').props.style)?.backgroundColor,
    ).not.toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(sheetMenuNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
      expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Плейлист 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
