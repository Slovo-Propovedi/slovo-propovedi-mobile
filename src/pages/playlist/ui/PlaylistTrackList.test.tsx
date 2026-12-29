import { act, fireEvent, type RenderResult, screen, within } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import {
  FlatList,
  type ListRenderItem,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { type TestInstance } from 'test-renderer'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createKeyDownEvent, pressGestureGrant, pressGestureRelease } from 'shared/lib/testing'
import { installFakeDom } from 'shared/lib/testing/installFakeDom'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { type PreacherPressTarget } from 'shared/routing'
import { FOCUS_RING_TEST_ID } from 'shared/ui/focus-ring/FocusRing'
import { INDENTS } from 'shared/ui/theme'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { usePlaylistRowFocus } from './playlistRowFocusContext'
import { PlaylistTrackList } from './PlaylistTrackList'
import { type TracksListData } from './usePlaylistNavigationOptions'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useScreenChromePadding: jest.fn(),
}))

const mockUseScreenChromePadding = jest.requireMock('shared/ui/layout')
  .useScreenChromePadding as jest.Mock

const NO_CHROME = { bottomChromeHeight: 0, topChromeHeight: 0 }

beforeEach(() => {
  mockUseScreenChromePadding.mockReturnValue(NO_CHROME)
})

const RESERVE = 158
const LIST_TEST_ID = 'playlist-track-list'
const SEPARATOR_COLOR = 'rgba(255,255,255,0.2)'
const BETWEEN_CARDS = 'между карточками'
const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const buildTrack = (id: string, title: string): TracksListData[number] => ({
  artwork: null,
  audioUrl: undefined,
  blurhash: null,
  id,
  imageHeight: null,
  imageWidth: null,
  sermon: { artist: 'Автор', artwork: null, id, title },
  subtitle: '',
  title,
})

const DATA = [buildTrack('sermon-1', 'Первая'), buildTrack('sermon-2', 'Вторая')]

const renderRow: ListRenderItem<TracksListData[number]> = ({ item }) => <Text>{item.title}</Text>

const GatedRow = ({ index }: { index: number }) => {
  const gate = usePlaylistRowFocus(index)

  return (
    <View testID={`row-${index}`} onFocus={gate?.onFocus} tabIndex={gate?.tabIndex}>
      <Text>{gate?.highlighted === true ? 'highlighted' : 'idle'}</Text>
      <View testID={`menu-${index}`} tabIndex={gate?.menuTabIndex} />
    </View>
  )
}
const renderGatedRow: ListRenderItem<TracksListData[number]> = ({ index }) => (
  <GatedRow index={index} />
)

const listElement = ({
  contentPull = 0,
  data = DATA,
  dominantColor = '#000000',
  emptyMessageColor,
  headerBlockHeight,
  headerElement = <Text>Заголовок</Text>,
  isLoadingMore,
  isSummaryFooterHidden,
  onContainerFocus,
  onEndReached,
  onPressPreacher,
  onPressPreachersTitle,
  renderItem = renderRow,
  reserveHeight = RESERVE,
  summary = { count: data.length, preachers: [], totalDurationSeconds: null },
  textColor = '#ffffff',
}: {
  contentPull?: number
  data?: TracksListData
  dominantColor?: string
  emptyMessageColor?: string
  headerBlockHeight?: number
  headerElement?: ReactElement
  isLoadingMore?: boolean
  isSummaryFooterHidden?: boolean
  onContainerFocus?: () => void
  onEndReached?: () => void
  onPressPreacher?: (target: PreacherPressTarget) => void
  onPressPreachersTitle?: () => void
  renderItem?: ListRenderItem<TracksListData[number]>
  reserveHeight?: number
  summary?: FooterSummary
  textColor?: string
} = {}) => (
  <PlaylistTrackList
    data={data}
    summary={summary}
    style={{ flex: 1 }}
    emptyMessage='Пусто'
    onScroll={jest.fn()}
    textColor={textColor}
    renderItem={renderItem}
    pullGesture={Gesture.Pan()}
    onEndReached={onEndReached}
    dominantColor={dominantColor}
    reserveHeight={reserveHeight}
    headerElement={headerElement}
    isLoadingMore={isLoadingMore}
    separatorColor={SEPARATOR_COLOR}
    contentPull={shared(contentPull)}
    onPressPreacher={onPressPreacher}
    onContainerFocus={onContainerFocus}
    headerBlockHeight={headerBlockHeight}
    emptyMessageColor={emptyMessageColor}
    isSummaryFooterHidden={isSummaryFooterHidden}
    onPressPreachersTitle={onPressPreachersTitle}
  />
)

const translations = (container: RenderResult['container']): number[] =>
  container
    .queryAll(node => Array.isArray(StyleSheet.flatten(node.props.style)?.transform))
    .map(node => {
      const transform = StyleSheet.flatten(node.props.style).transform as Array<{
        translateY?: number
      }>

      return transform[0]?.translateY ?? 0
    })

// Walks up from the list to the native focus container: the only node the
// D-pad gate makes focusable.
const findFocusContainer = (list: TestInstance): TestInstance => {
  let node: null | TestInstance = list.parent

  while (node !== null) {
    if (node.props.focusable !== undefined) return node
    node = node.parent
  }

  throw new Error('Expected the list focus container, none found')
}

const footerHeights = (container: RenderResult['container']): number[] =>
  container
    .queryAll(node => typeof StyleSheet.flatten(node.props.style)?.height === 'number')
    .map(node => Number(StyleSheet.flatten(node.props.style).height))

describe('<PlaylistTrackList>', () => {
  test('tunes the virtualization window like the offline list', async () => {
    const { getByTestId } = await renderWithProviders(listElement())
    const list = getByTestId(LIST_TEST_ID)

    expect(list.props.initialNumToRender).toBe(8)
    expect(list.props.maxToRenderPerBatch).toBe(8)
    expect(list.props.windowSize).toBe(7)
  })

  test('anchors the first visible row while the in-flow header reflows', async () => {
    const { getByTestId } = await renderWithProviders(listElement())

    // A rotation changes the hero header height and would otherwise shift every
    // scrolled row by that delta under a fixed content offset. VirtualizedList
    // shifts the requested index by one for the ListHeaderComponent, so the
    // first data row (not the header itself) is the anchor.
    expect(getByTestId(LIST_TEST_ID).props.maintainVisibleContentPosition).toEqual({
      minIndexForVisible: 1,
    })
  })

  test('falls back to a unique key for a row without an id', async () => {
    const { getByTestId } = await renderWithProviders(listElement())

    expect(getByTestId(LIST_TEST_ID).props.keyExtractor({ id: undefined }, 3)).toBe(
      'playlist-track-3',
    )
  })

  test('moves every sermon row and its separator with the pull', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42 }))

    // 2 rows + 1 separator + summary footer, all translated as pull blocks.
    expect(translations(container)).toEqual([42, 42, 42, 42])
  })

  test('keeps the header at its anchor while the cells translate', async () => {
    const { container, getByText } = await renderWithProviders(listElement({ contentPull: 42 }))

    expect(StyleSheet.flatten(getByText('Заголовок').props.style)?.transform).toBeUndefined()
    expect(translations(container)).toEqual([42, 42, 42, 42])
  })

  test('clamps the cells to the cover reserve, like the hero', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: RESERVE * 4 }))

    expect(translations(container)).toEqual([RESERVE, RESERVE, RESERVE, RESERVE])
  })

  test('returns the cells to rest when the pull collapses to zero', async () => {
    const { container, rerender } = await renderWithProviders(listElement({ contentPull: 42 }))
    expect(translations(container)).toEqual([42, 42, 42, 42])

    await rerender(listElement())

    expect(translations(container)).toEqual([0, 0, 0, 0])
  })

  test('translates the empty message with the pull', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42, data: [] }))

    expect(translations(container)).toEqual([42])
  })

  test('reserves the frozen pull as extra scroll room at the list end', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42 }))

    expect(footerHeights(container)).toContain(42)
  })

  test('clamps the end reserve to the cover reserve, like the rows', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: RESERVE * 4 }))

    expect(footerHeights(container)).toContain(RESERVE)
  })

  test('shrinks the end reserve to zero as the pull settles', async () => {
    const { container, rerender } = await renderWithProviders(listElement({ contentPull: 42 }))
    expect(footerHeights(container)).toContain(42)

    await rerender(listElement())

    expect(footerHeights(container)).not.toContain(42)
  })

  test('shows the playlist summary in the footer', async () => {
    await renderWithProviders(
      listElement({
        summary: { count: 2, preachers: [], totalDurationSeconds: 3000 },
      }),
    )

    expect(screen.getByText('2 проповеди, 50 минут')).toBeTruthy()
  })

  test('hides the summary footer block while keeping the pull-end reserve', async () => {
    const { container } = await renderWithProviders(
      listElement({
        contentPull: 42,
        isSummaryFooterHidden: true,
        summary: { count: 2, preachers: [], totalDurationSeconds: 3600 },
      }),
    )

    expect(screen.queryByText('2 проповеди, 1 час')).toBeNull()
    expect(footerHeights(container)).toContain(42)
  })

  test('shows an inline footer spinner only while the next page loads', async () => {
    const { container, rerender } = await renderWithProviders(listElement({ isLoadingMore: true }))

    const spinners = container.queryAll(node => node.type === 'ActivityIndicator')
    expect(spinners).toHaveLength(1)
    expect(StyleSheet.flatten(spinners[0].props.style)?.paddingVertical).toBe(INDENTS.medium)

    await rerender(listElement())
    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(0)
  })

  test('forwards reaching the list end to the owner', async () => {
    const onEndReached = jest.fn()
    const { getByTestId } = await renderWithProviders(listElement({ onEndReached }))

    await act(async () => {
      getByTestId(LIST_TEST_ID).props.onEndReached()
    })

    expect(onEndReached).toHaveBeenCalledTimes(1)
  })

  test('forwards a preacher title press to the owner', async () => {
    const onPressPreachersTitle = jest.fn()
    await renderWithProviders(
      listElement({
        onPressPreachersTitle,
        summary: {
          count: 1,
          preachers: [{ avatar: null, name: 'Вовк Андрей Александрович' }],
          totalDurationSeconds: 60,
        },
      }),
    )

    await fireEvent.press(screen.getByLabelText('Проповедники в этом плейлисте'))

    expect(onPressPreachersTitle).toHaveBeenCalledTimes(1)
  })

  test('forwards a preacher card press to the owner', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      listElement({
        onPressPreacher,
        summary: {
          count: 1,
          preachers: [{ avatar: null, id: 'p-1', name: 'Вовк Андрей Александрович' }],
          totalDurationSeconds: 60,
        },
      }),
    )

    await fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({
      identity: { avatar: null, id: 'p-1', name: 'Вовк Андрей Александрович' },
      preacher: 'p-1',
    })
  })

  test('colors the empty message from the palette', async () => {
    await renderWithProviders(
      listElement({ data: [], emptyMessageColor: 'rgba(255, 255, 255, 0.75)' }),
    )

    expect(screen.getByText('Пусто')).toHaveStyle({ color: 'rgba(255, 255, 255, 0.75)' })
  })

  test('asks the owner to scroll the list into view when the container gains focus', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const onContainerFocus = jest.fn()
    const { getByTestId } = await renderWithProviders(listElement({ onContainerFocus }))

    await act(async () => {
      findFocusContainer(getByTestId(LIST_TEST_ID)).props.onFocus?.()
    })

    expect(onContainerFocus).toHaveBeenCalledTimes(1)
  })

  test('anchors the focus ring and both hint states to the track list viewport', async () => {
    const TOP_CHROME = 72
    mockUseScreenChromePadding.mockReturnValue({
      bottomChromeHeight: 0,
      topChromeHeight: TOP_CHROME,
    })
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { container, getByTestId, getByText } = await renderWithProviders(listElement())
      const list = getByTestId(LIST_TEST_ID)

      await act(async () => {
        list.props.onLayout({
          nativeEvent: { layout: { height: 340, width: 500, x: 4, y: 90 } },
        })
      })

      const containerNode = findFocusContainer(list)
      await act(async () => {
        containerNode.props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        container.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0].props.style,
      )
      expect(ring).toMatchObject({ height: 340, left: 4, top: 90, width: 500 })

      const findChipLayer = () =>
        StyleSheet.flatten(
          container.queryAll(node => {
            const style = StyleSheet.flatten(node.props.style)

            return style?.position === 'absolute' && style?.zIndex === 2
          })[0].props.style,
        )
      const chipTop = 90 + TOP_CHROME + INDENTS.low
      expect(findChipLayer()).toMatchObject({ left: 4, top: chipTop, width: 500 })

      await fireEvent(containerNode, 'pressIn')
      await fireEvent(containerNode, 'pressOut')

      expect(getByText('Назад')).toBeTruthy()
      expect(findChipLayer()).toMatchObject({ left: 4, top: chipTop, width: 500 })
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('trims the measured title and description block from the tv focus viewport', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { container, getByTestId } = await renderWithProviders(
        listElement({ headerBlockHeight: 180 }),
      )
      const list = getByTestId(LIST_TEST_ID)

      await act(async () => {
        list.props.onLayout({
          nativeEvent: { layout: { height: 500, width: 500, x: 8, y: 90 } },
        })
      })
      const containerNode = findFocusContainer(list)
      await act(async () => {
        containerNode.props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        container.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0].props.style,
      )
      expect(ring).toMatchObject({ height: 320, left: 8, top: 270, width: 500 })
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('keeps the raw viewport off TV even when a header block height is reported', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { container, getByTestId } = await renderWithProviders(
      listElement({ headerBlockHeight: 180 }),
    )
    const list = getByTestId(LIST_TEST_ID)

    try {
      await act(async () => {
        list.props.onLayout({
          nativeEvent: { layout: { height: 500, width: 500, x: 8, y: 90 } },
        })
      })
      await act(async () => {
        findFocusContainer(list).props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        container.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0].props.style,
      )
      expect(ring).toMatchObject({ height: 500, left: 8, top: 90, width: 500 })
    } finally {
      restorePlatform.restore()
    }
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
      const { container, getByTestId } = await renderWithProviders(listElement())

      await act(async () => {
        findFocusContainer(getByTestId(LIST_TEST_ID)).props.onFocus?.()
      })

      // The top-anchored hint floats below the header islands/tab bar, above
      // the list content, so it never covers the first row.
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

  describe('keyboard focus (web)', () => {
    let restorePlatform: ReturnType<typeof jest.replaceProperty>
    let scrollToIndexSpy: jest.SpyInstance

    beforeEach(() => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      scrollToIndexSpy = jest
        .spyOn(FlatList.prototype, 'scrollToIndex')
        .mockImplementation(() => undefined)
    })

    afterEach(() => {
      restorePlatform.restore()
      scrollToIndexSpy.mockRestore()
    })

    const renderGated = async () => {
      const result = await renderWithProviders(listElement({ renderItem: renderGatedRow }))
      const pressKey = (key: string) =>
        act(async () => {
          const handler = result.container.queryAll(
            node => typeof node.props.onKeyDown === 'function',
          )[0]
          handler?.props.onKeyDown(createKeyDownEvent(key))
        })

      return { ...result, pressKey }
    }

    test('keeps the list scroll host out of the web tab order and free of a UA outline', async () => {
      const { getByTestId } = await renderWithProviders(listElement())
      const list = getByTestId(LIST_TEST_ID)

      expect(list.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(list.props.style)).toMatchObject({
        flex: 1,
        outlineStyle: 'none',
      })
    })

    test('ropes the first row into the single entry tab stop', async () => {
      const { getByTestId } = await renderGated()

      expect(getByTestId('row-0').props.tabIndex).toBe(0)
      expect(getByTestId('menu-0').props.tabIndex).toBe(-1)
      expect(getByTestId('row-1').props.tabIndex).toBe(-1)
    })

    test('a Tab keydown bubbling from a header control leaves every row idle', async () => {
      // The playlist header renders inside the list container, so its Tab
      // keydown bubbles to the list gate while focus is still on that control:
      // the add-all button, the search field or its mic.
      const { container, getByTestId } = await renderWithProviders(
        listElement({
          headerElement: (
            <View testID='header-controls'>
              <View tabIndex={0} testID='add-all' onFocus={jest.fn()} />
              <TextInput testID='search-input' />
              <View testID='mic' tabIndex={0} onFocus={jest.fn()} />
            </View>
          ),
          renderItem: renderGatedRow,
        }),
      )
      const pressKey = async (key: string) => {
        await act(async () => {
          const handler = container.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
          handler?.props.onKeyDown(createKeyDownEvent(key))
        })
      }

      await pressKey('Tab')

      expect(getByTestId('row-0').props.tabIndex).toBe(0)
      expect(getByTestId('row-1').props.tabIndex).toBe(-1)
      expect(within(getByTestId('row-0')).getByText('idle')).toBeTruthy()
    })

    test('shows the playlist hint chip while a row holds focus and hides it on pointer input', async () => {
      const { getByTestId, queryByText } = await renderGated()

      await act(async () => {
        getByTestId('row-0').props.onFocus()
      })

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('к плееру')).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()

      await act(async () => {
        isKeyboardFocusAtom(getSharedTestCtx(), false)
      })

      expect(queryByText('к плееру')).toBeNull()
      expect(queryByText('по списку')).toBeNull()
    })

    test('shows the slider hint chip only inside the slider region and never duplicates the track-list chip', async () => {
      const dom = installFakeDom()
      try {
        await renderWithProviders(
          listElement({
            renderItem: renderGatedRow,
            summary: {
              count: 1,
              preachers: [{ avatar: null, name: 'Вовк Андрей Александрович' }],
              totalDurationSeconds: null,
            },
          }),
        )
        const focus = async (isCard: boolean) => {
          Object.defineProperty(dom.document, 'activeElement', {
            configurable: true,
            value: {
              closest: (selector: string) => {
                if (selector === '[data-testid="slider-root"]') return {}
                if (isCard && selector === '[data-testid="slider-item"]') return {}

                return null
              },
            },
            writable: true,
          })
          await act(async () => {
            dom.document.getListeners('focusin').forEach(listener => listener())
          })
        }

        expect(screen.queryByText(BETWEEN_CARDS)).toBeNull()

        await focus(true)
        expect(screen.getByText(BETWEEN_CARDS)).toBeTruthy()
        expect(screen.getByText('к плееру')).toBeTruthy()
        expect(screen.queryByText('по списку')).toBeNull()

        await focus(false)
        expect(screen.getByText('между слайдерами')).toBeTruthy()
        expect(screen.queryByText(BETWEEN_CARDS)).toBeNull()
      } finally {
        dom.restore()
      }
    })

    test('entry focus and Tab exit rove the row and menu stops', async () => {
      const { getByTestId, pressKey } = await renderGated()

      await act(async () => {
        getByTestId('row-0').props.onFocus()
      })
      await pressKey('ArrowDown')
      expect(getByTestId('row-0').props.tabIndex).toBe(-1)
      expect(getByTestId('menu-0').props.tabIndex).toBe(0)

      await pressKey('ArrowDown')
      expect(getByTestId('row-1').props.tabIndex).toBe(0)
      expect(getByTestId('menu-0').props.tabIndex).toBe(-1)
      expect(scrollToIndexSpy).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })

      // Tab while entered hands the list back to the page: the first row is the
      // entry stop again and every other element is roved past.
      await pressKey('Tab')
      expect(getByTestId('row-0').props.tabIndex).toBe(0)
      expect(getByTestId('menu-0').props.tabIndex).toBe(-1)
      expect(getByTestId('row-1').props.tabIndex).toBe(-1)
    })

    test('focusing a lower row enters the list there without scrolling', async () => {
      const { getByTestId, pressKey } = await renderGated()

      await act(async () => {
        getByTestId('row-1').props.onFocus()
      })

      expect(getByTestId('row-1').props.tabIndex).toBe(0)
      expect(getByTestId('row-0').props.tabIndex).toBe(-1)
      expect(scrollToIndexSpy).not.toHaveBeenCalled()

      // Arrows continue the rove from the row that gained focus.
      await pressKey('ArrowUp')
      expect(getByTestId('menu-0').props.tabIndex).toBe(0)
      expect(getByTestId('row-1').props.tabIndex).toBe(-1)
    })

    test('forwards a scroll-to-index retry to the list', async () => {
      const { getByTestId } = await renderGated()

      expect(getByTestId(LIST_TEST_ID).props.onScrollToIndexFailed).toEqual(expect.any(Function))
    })
  })

  describe('android touch (D-pad gate on a touch phone)', () => {
    let restorePlatform: ReturnType<typeof jest.replaceProperty>

    beforeEach(() => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
      // Hardware OK arms keyboard modality before it enters the list.
      isKeyboardFocusAtom(getSharedTestCtx(), true)
    })

    afterEach(() => {
      restorePlatform.restore()
    })

    const renderGatedList = () => renderWithProviders(listElement({ renderItem: renderGatedRow }))

    test('a touch press on the cover never enters the list', async () => {
      const { getByTestId } = await renderGatedList()
      const container = findFocusContainer(getByTestId(LIST_TEST_ID))

      // A finger on the cover reaches the container as a touch responder: the
      // whole viewport stays inside its press rect for the entire swipe, so the
      // release used to fire the container press and enter the list.
      await pressGestureGrant(container)
      await pressGestureRelease(container)

      expect(within(getByTestId('row-0')).getByText('idle')).toBeTruthy()
    })

    test('the container never claims touch responsiveness, so the scroll keeps it', async () => {
      const { getByTestId } = await renderGatedList()
      const container = findFocusContainer(getByTestId(LIST_TEST_ID))

      // A JS touch claim on the container makes the native JSResponderHandler
      // intercept the child ScrollView and cancel its drag, so a swipe that
      // starts on the cover cannot scroll. The scroll surface must stay
      // unclaimed; only keyboard activation may reach the container.
      expect(container.props.onStartShouldSetResponder).toBeUndefined()
    })

    test('an OK key press on the focused container still enters the list', async () => {
      const { getByTestId } = await renderGatedList()
      const container = findFocusContainer(getByTestId(LIST_TEST_ID))

      // The fork dispatches remote press-in/press-out on ENTER/DPAD_CENTER of
      // the focused view; the press-out is the key equivalent of onPress.
      await fireEvent(container, 'pressIn')
      await fireEvent(container, 'pressOut')

      expect(within(getByTestId('row-0')).getByText('highlighted')).toBeTruthy()
    })
  })

  test('native keeps the default tab semantics', async () => {
    const { getByTestId } = await renderWithProviders(listElement({ renderItem: renderGatedRow }))

    expect(getByTestId('row-0').props.tabIndex).toBeUndefined()
    expect(getByTestId('menu-0').props.tabIndex).toBeUndefined()
    expect(getByTestId('row-1').props.tabIndex).toBeUndefined()
    expect(getByTestId(LIST_TEST_ID).props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(getByTestId(LIST_TEST_ID).props.style)?.outlineStyle).toBeUndefined()
  })

  test('marks the hidden playlist region aria-hidden while the fullscreen player is expanded', async () => {
    const ctx = getSharedTestCtx()
    isPlayerExpandedAtom(ctx, true)

    try {
      const { container } = await renderWithProviders(listElement())

      expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(1)
    } finally {
      await act(async () => {
        isPlayerExpandedAtom(ctx, false)
      })
    }
  })

  test('leaves the playlist region in the tab cycle while the fullscreen player is closed', async () => {
    isPlayerExpandedAtom(getSharedTestCtx(), false)
    const { container } = await renderWithProviders(listElement())

    expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(0)
  })
})
