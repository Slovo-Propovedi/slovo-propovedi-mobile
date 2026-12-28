import { act, fireEvent, screen } from '@testing-library/react-native'
import { BackHandler, FlatList, Platform, StyleSheet, Text } from 'react-native'
import { getListItemCardArtworkSize } from 'entities/list-item'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { createKeyDownEvent } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui/focus-ring/FocusRing'
import { PressableButton } from 'shared/ui/pressable-button'
import { INDENTS } from 'shared/ui/theme'
import { type PlaylistListItemData } from '../model'
import { PlaylistList } from './PlaylistList'

const BASE_WIDTH = 390

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useLayoutBaseWidth: () => BASE_WIDTH,
    useScreenChromePadding: jest.fn(),
  }
})

const mockUseScreenChromePadding = jest.requireMock('shared/ui/layout')
  .useScreenChromePadding as jest.Mock

jest.mock('shared/ui/collapsing-navbar-driver', () => ({
  useCollapsingNavbarDriver: jest.fn(() => ({ headerBgOpacity: 0 })),
}))

jest.mock('../lib/useCollapsingHeader', () => ({
  TITLE_TOP_GAP: 80,
  useCollapsingHeader: () => ({
    darkenStart: { value: 0 },
    headerHeight: 100,
    onTitleLayout: jest.fn(),
    scrollHandler: jest.fn(),
    scrollY: { value: 0 },
    titleAppearThreshold: { value: Number.MAX_SAFE_INTEGER },
  }),
}))

jest.mock('shared/ui', () => {
  const { View } = jest.requireActual('react-native')
  const {
    ListFocusContainer,
    ListFocusHintChip,
    ListRowItem,
    PLAYLIST_TRACK_HINTS,
    useListFocusViewportMeasurement,
  } = jest.requireActual('shared/ui/list-focus-container')
  const { webScrollHostProps } = jest.requireActual('shared/ui/webFocusOutline')

  return {
    CoverImage: () => <View />,
    ListFocusContainer,
    ListFocusHintChip,
    ListRowItem,
    PLAYLIST_TRACK_HINTS,
    PlaylistLetterAvatar: () => <View />,
    useListFocusViewportMeasurement,
    webScrollHostProps,
  }
})

const TITLE = 'Раздел проповедей'
const PLAYLIST_A_TITLE = 'Плейлист о вере'
const PLAYLIST_B_TITLE = 'Плейлист о любви'
const EMPTY_TEXT = 'Нет плейлистов'
const FOOTER_TEXT = 'Создать плейлист'

const makeItem = (id: string, title: string): PlaylistListItemData => ({
  artwork: null,
  id,
  title,
})

describe('<PlaylistList>', () => {
  beforeEach(() => {
    mockUseScreenChromePadding.mockReturnValue({ bottomChromeHeight: 0, topChromeHeight: 0 })
  })

  test('renders the title and the playlist rows', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistList
        title={TITLE}
        onPressPlaylist={jest.fn()}
        playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
      />,
    )

    expect(getByText(TITLE)).toBeTruthy()
    expect(getByText(PLAYLIST_A_TITLE)).toBeTruthy()
    expect(getByText(PLAYLIST_B_TITLE)).toBeTruthy()
  })

  test('fires onPressPlaylist with the pressed item', async () => {
    const onPressPlaylist = jest.fn()
    const item = makeItem('a', PLAYLIST_A_TITLE)

    const { getByText } = await renderWithProviders(
      <PlaylistList title={TITLE} playlists={[item]} onPressPlaylist={onPressPlaylist} />,
    )

    fireEvent.press(getByText(PLAYLIST_A_TITLE))

    expect(onPressPlaylist).toHaveBeenCalledWith(item)
  })

  test('shows the empty text when there are no playlists', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistList title={TITLE} playlists={[]} onPressPlaylist={jest.fn()} />,
    )

    expect(getByText(EMPTY_TEXT)).toBeTruthy()
  })

  test('leaves the row gutter to the rows and rules a hairline above the first card', async () => {
    const { container, getByText } = await renderWithProviders(
      <PlaylistList
        title={TITLE}
        onPressPlaylist={jest.fn()}
        playlists={[makeItem('a', PLAYLIST_A_TITLE)]}
      />,
    )

    const list = container.queryAll(
      node => node.props?.contentContainerStyle != null && node.props?.data != null,
    )[0]
    const contentStyle = StyleSheet.flatten(list.props.contentContainerStyle)
    // The rows self-margin to the 24dp gutter; the list adds no inner pad.
    expect(contentStyle.paddingHorizontal).toBeUndefined()

    // The title keeps the same 24dp content gutter.
    const titleContainer = getByText(TITLE).parent
    expect(StyleSheet.flatten(titleContainer?.props.style)?.paddingHorizontal).toBe(INDENTS.high)

    const hairlines = container.queryAll(
      node =>
        node.type === 'View' &&
        StyleSheet.flatten(node.props.style)?.borderTopWidth === StyleSheet.hairlineWidth,
    )
    expect(hairlines).toHaveLength(1)
    expect(StyleSheet.flatten(hairlines[0].props.style).borderTopColor).toBeDefined()
  })

  test('starts separators at the playlist text column', async () => {
    const { container } = await renderWithProviders(
      <PlaylistList
        title={TITLE}
        onPressPlaylist={jest.fn()}
        playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
      />,
    )

    const separators = container.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return node.type === 'View' && style?.height === 1 && style?.marginVertical === INDENTS.low
    })
    expect(separators).toHaveLength(1)
    // Row margin (12) + card padding (12) + cover + header gap (16).
    expect(StyleSheet.flatten(separators[0].props.style).marginLeft).toBe(
      getListItemCardArtworkSize(BASE_WIDTH) + INDENTS.middle + INDENTS.middle + INDENTS.medium,
    )
  })

  test('renders the footer below the rows', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistList
        title={TITLE}
        onPressPlaylist={jest.fn()}
        listFooter={() => <Text>{FOOTER_TEXT}</Text>}
        playlists={[makeItem('a', PLAYLIST_A_TITLE)]}
      />,
    )

    expect(getByText(FOOTER_TEXT)).toBeTruthy()
  })

  test('sits the TV hint chip below the top chrome', async () => {
    const TOP_CHROME = 72
    mockUseScreenChromePadding.mockReturnValue({
      bottomChromeHeight: 0,
      topChromeHeight: TOP_CHROME,
    })
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { container } = await renderWithProviders(
        <PlaylistList
          title={TITLE}
          onPressPlaylist={jest.fn()}
          playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
        />,
      )
      const focusContainer = container.queryAll(
        node => node.props.focusable !== undefined && typeof node.props.onFocus === 'function',
      )[0]

      await act(async () => {
        focusContainer.props.onFocus()
      })

      const layer = container.queryAll(
        node =>
          StyleSheet.flatten(node.props.style)?.position === 'absolute' &&
          typeof StyleSheet.flatten(node.props.style)?.top === 'number',
      )[0]
      expect(StyleSheet.flatten(layer.props.style).top).toBe(TOP_CHROME + INDENTS.low)
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('anchors the focus ring and both hint states to the list viewport', async () => {
    const TOP_CHROME = 72
    mockUseScreenChromePadding.mockReturnValue({
      bottomChromeHeight: 0,
      topChromeHeight: TOP_CHROME,
    })
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { container, getByText } = await renderWithProviders(
        <PlaylistList
          title={TITLE}
          onPressPlaylist={jest.fn()}
          playlists={[makeItem('a', PLAYLIST_A_TITLE)]}
        />,
      )
      const list = container.queryAll(
        node => node.props?.contentContainerStyle != null && node.props?.data != null,
      )[0]
      // The scrolling header (title + hairline) is not part of the list: its
      // measured height shifts the ring below the header instead of enclosing it.
      const title = container.queryAll(node => node.props?.children === TITLE)[0]
      let measuredHeader: typeof title | undefined = title
      while (measuredHeader) {
        if (
          typeof measuredHeader.props?.onLayout === 'function' &&
          StyleSheet.flatten(measuredHeader.props?.style) == null
        )
          break

        measuredHeader = measuredHeader.parent ?? undefined
      }
      if (!measuredHeader) throw new Error('expected the measured header wrapper')

      await act(async () => {
        measuredHeader.props.onLayout({ nativeEvent: { layout: { height: 44 } } })
        list.props.onLayout({
          nativeEvent: { layout: { height: 620, width: 600, x: 8, y: 120 } },
        })
      })

      const focusContainer = container.queryAll(
        node => node.props.focusable !== undefined && typeof node.props.onFocus === 'function',
      )[0]
      await act(async () => {
        focusContainer.props.onFocus()
      })

      // Header reserve = native header (100) + TITLE_TOP_GAP (80) + header (44).
      const listTop = 120 + 100 + 80 + 44
      const listHeight = 620 - (100 + 80 + 44)
      const ring = StyleSheet.flatten(
        container.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0].props.style,
      )
      expect(ring).toMatchObject({ height: listHeight, left: 8, top: listTop, width: 600 })

      const findChipLayer = () =>
        StyleSheet.flatten(
          container.queryAll(node => {
            const style = StyleSheet.flatten(node.props.style)

            return style?.position === 'absolute' && style?.zIndex === 2
          })[0].props.style,
        )
      const chipTop = listTop + TOP_CHROME + INDENTS.low
      expect(findChipLayer()).toMatchObject({ left: 8, top: chipTop, width: 600 })

      await fireEvent(focusContainer, 'pressIn')
      await fireEvent(focusContainer, 'pressOut')

      expect(getByText('Назад')).toBeTruthy()
      expect(findChipLayer()).toMatchObject({ left: 8, top: chipTop, width: 600 })
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('re-entering restores native focus to the last focused row after Back', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const addEventListener = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockReturnValue({ remove: jest.fn() })
    const ctx = getSharedTestCtx()
    isKeyboardFocusAtom(ctx, true)

    try {
      const { container, getByText } = await renderWithProviders(
        <PlaylistList
          title={TITLE}
          onPressPlaylist={jest.fn()}
          playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
        />,
      )
      const focusContainer = container.queryAll(
        node => node.props.focusable !== undefined && typeof node.props.onFocus === 'function',
      )[0]
      const rowFor = (title: string) => {
        let node = getByText(title).parent
        while (node && node.props.focusable === undefined) node = node.parent
        if (!node) throw new Error(`row for ${title} was not found`)

        return node
      }

      await fireEvent(focusContainer, 'pressIn')
      await fireEvent(focusContainer, 'pressOut')
      await fireEvent(rowFor(PLAYLIST_B_TITLE), 'focus')
      expect(rowFor(PLAYLIST_B_TITLE).props.hasTVPreferredFocus).toBe(false)

      await act(async () => {
        addEventListener.mock.calls[0]?.[1]?.(null as never)
      })
      await fireEvent(focusContainer, 'pressIn')
      await fireEvent(focusContainer, 'pressOut')

      expect(rowFor(PLAYLIST_B_TITLE).props.hasTVPreferredFocus).toBe(true)
      expect(rowFor(PLAYLIST_A_TITLE).props.hasTVPreferredFocus).toBe(false)
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('keeps the list scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { container } = await renderWithProviders(
        <PlaylistList
          title={TITLE}
          onPressPlaylist={jest.fn()}
          playlists={[makeItem('a', PLAYLIST_A_TITLE)]}
        />,
      )
      const list = container.queryAll(
        node => node.props?.contentContainerStyle != null && node.props?.data != null,
      )[0]

      expect(list.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(list.props.style)).toMatchObject({ outlineStyle: 'none' })
    } finally {
      restorePlatform.restore()
    }
  })

  describe('keyboard focus (web)', () => {
    let restorePlatform: ReturnType<typeof jest.replaceProperty>
    let scrollToIndexSpy: jest.SpyInstance
    let scrollToEndSpy: jest.SpyInstance

    beforeEach(() => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      scrollToIndexSpy = jest
        .spyOn(FlatList.prototype, 'scrollToIndex')
        .mockImplementation(() => undefined)
      scrollToEndSpy = jest
        .spyOn(FlatList.prototype, 'scrollToEnd')
        .mockImplementation(() => undefined)
    })

    afterEach(() => {
      restorePlatform.restore()
      scrollToIndexSpy.mockRestore()
      scrollToEndSpy.mockRestore()
    })

    const renderRows = async ({ withFooter = false }: { withFooter?: boolean } = {}) => {
      const onPressPlaylist = jest.fn()
      const onPressFooter = jest.fn()
      const footer = (focus: ListFocusGate | undefined) => (
        <PressableButton
          ref={focus?.rowRef}
          onPress={onPressFooter}
          onFocus={focus?.onFocus}
          tabIndex={focus?.tabIndex}
          accessibilityLabel={FOOTER_TEXT}
        >
          <Text>{FOOTER_TEXT}</Text>
        </PressableButton>
      )
      const result = await renderWithProviders(
        <PlaylistList
          title={TITLE}
          onPressPlaylist={onPressPlaylist}
          listFooter={withFooter ? footer : undefined}
          playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
        />,
      )
      const getRow = (title: string) => result.getByRole('button', { name: new RegExp(title) })
      const getFooter = () => result.getByRole('button', { name: FOOTER_TEXT })
      const pressKey = (key: string) =>
        act(async () => {
          const handler = result.container.queryAll(
            node => typeof node.props.onKeyDown === 'function',
          )[0]
          handler?.props.onKeyDown(createKeyDownEvent(key))
        })
      const focusRow = (title: string) =>
        act(async () => {
          getRow(title).props.onFocus()
        })

      return { ...result, focusRow, getFooter, getRow, onPressFooter, onPressPlaylist, pressKey }
    }

    test('keeps the first row as the single tab stop before entry', async () => {
      const { getRow } = await renderRows()

      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
      expect(
        StyleSheet.flatten(getRow(PLAYLIST_A_TITLE).props.style).backgroundColor,
      ).toBeUndefined()
    })

    test('focusing the list enters it and highlights the first row', async () => {
      const { focusRow, getRow } = await renderRows()

      await focusRow(PLAYLIST_A_TITLE)

      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(StyleSheet.flatten(getRow(PLAYLIST_A_TITLE).props.style).backgroundColor).toBeTruthy()
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
    })

    test('focusing a lower row enters the list there without scrolling', async () => {
      const { focusRow, getRow, pressKey } = await renderRows()

      await focusRow(PLAYLIST_B_TITLE)

      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(0)
      expect(StyleSheet.flatten(getRow(PLAYLIST_B_TITLE).props.style).backgroundColor).toBeTruthy()
      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(-1)
      expect(scrollToIndexSpy).not.toHaveBeenCalled()

      // Arrows continue the rove from the row that gained focus.
      await pressKey('ArrowUp')
      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
    })

    test('tabbing while entered hands the list back to the page', async () => {
      const { focusRow, getRow, pressKey } = await renderRows()
      await focusRow(PLAYLIST_A_TITLE)

      await pressKey('Tab')

      // The entry stop is restored and no row stays highlighted.
      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(
        StyleSheet.flatten(getRow(PLAYLIST_A_TITLE).props.style).backgroundColor,
      ).toBeUndefined()
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
    })

    test('arrows rove through the rows and scroll the roved one into view', async () => {
      const { focusRow, getRow, pressKey } = await renderRows()
      await focusRow(PLAYLIST_A_TITLE)

      await pressKey('ArrowDown')

      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(-1)
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(0)
      expect(StyleSheet.flatten(getRow(PLAYLIST_B_TITLE).props.style).backgroundColor).toBeTruthy()
      expect(scrollToIndexSpy).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })

      await pressKey('ArrowUp')

      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
    })

    test('pressing the roved row opens it', async () => {
      const { focusRow, getRow, onPressPlaylist, pressKey } = await renderRows()
      await focusRow(PLAYLIST_A_TITLE)
      await pressKey('ArrowDown')

      fireEvent.press(getRow(PLAYLIST_B_TITLE))

      expect(onPressPlaylist).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'b', title: PLAYLIST_B_TITLE }),
      )
    })

    test('roves from the last row to the footer create stop and keeps the chip visible', async () => {
      const { focusRow, getFooter, getRow, pressKey } = await renderRows({ withFooter: true })
      await focusRow(PLAYLIST_B_TITLE)
      await pressKey('ArrowDown')

      expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBe(-1)
      expect(getFooter().props.tabIndex).toBe(0)
      expect(scrollToEndSpy).toHaveBeenCalledWith({ animated: true })
      expect(scrollToIndexSpy).not.toHaveBeenCalled()
      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()
    })

    test('keeps the footer create stop in the rove and exits the list with Tab', async () => {
      const { focusRow, getFooter, getRow, onPressFooter, pressKey } = await renderRows({
        withFooter: true,
      })
      await focusRow(PLAYLIST_B_TITLE)
      await pressKey('ArrowDown')
      expect(getFooter().props.tabIndex).toBe(0)

      await pressKey('ArrowDown')
      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(getFooter().props.tabIndex).toBe(-1)

      await pressKey('ArrowUp')
      expect(getFooter().props.tabIndex).toBe(0)

      await pressKey('Tab')
      expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBe(0)
      expect(getFooter().props.tabIndex).toBe(-1)
      expect(onPressFooter).not.toHaveBeenCalled()
    })

    test('shows the web region hint chip while focused and hides on pointer disarm', async () => {
      const { focusRow } = await renderRows()
      await focusRow(PLAYLIST_A_TITLE)

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('к плееру')).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()

      await act(async () => {
        isKeyboardFocusAtom(getSharedTestCtx(), false)
      })

      expect(screen.queryByText('Tab')).toBeNull()
      expect(screen.queryByText('↑/↓')).toBeNull()
    })
  })

  test('native keeps the default tab semantics and ignores the list keys', async () => {
    const { container, getByRole } = await renderWithProviders(
      <PlaylistList
        title={TITLE}
        onPressPlaylist={jest.fn()}
        playlists={[makeItem('a', PLAYLIST_A_TITLE), makeItem('b', PLAYLIST_B_TITLE)]}
      />,
    )
    const getRow = (title: string) => getByRole('button', { name: new RegExp(title) })

    await act(async () => {
      const handler = container.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
      handler?.props.onKeyDown(createKeyDownEvent('Tab'))
    })

    expect(getRow(PLAYLIST_A_TITLE).props.tabIndex).toBeUndefined()
    expect(getRow(PLAYLIST_B_TITLE).props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(getRow(PLAYLIST_A_TITLE).props.style).backgroundColor).toBeUndefined()
    const list = container.queryAll(
      node => node.props?.contentContainerStyle != null && node.props?.data != null,
    )[0]
    expect(list.props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(list.props.style)?.outlineStyle).toBeUndefined()
  })
})
