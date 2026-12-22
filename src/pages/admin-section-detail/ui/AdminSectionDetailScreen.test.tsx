import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { sectionsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { useAdminSectionDetail } from '../lib/useAdminSectionDetail'
import { AdminSectionDetailScreen } from './AdminSectionDetailScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ id: 'missing' }),
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}))

jest.mock('../lib/useAdminSectionDetail', () => ({ useAdminSectionDetail: jest.fn() }))

// MarqueeText renders the title twice (visible + measurer), so a single-Text
// stub keeps text queries unambiguous in list-row tests.
jest.mock('shared/ui/marquee-text/marquee-text', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    MarqueeText: ({ testID, text }: { testID?: string; text: string }) => (
      <Text testID={testID}>{text}</Text>
    ),
  }
})

// DraggableFlatList is a pure-JS reanimated list; a FlatList passthrough keeps
// the row rendering under test while still handing rows their drag handle.
jest.mock('react-native-draggable-flatlist', () => {
  const { FlatList } = jest.requireActual('react-native')

  return {
    __esModule: true,
    default: ({
      renderItem,
      ...props
    }: {
      renderItem: (params: {
        drag: () => void
        getIndex: () => number
        index: number
        item: unknown
      }) => React.ReactNode
    }) => (
      <FlatList
        {...props}
        renderItem={({ index, item }: { index: number; item: unknown }) =>
          renderItem({ drag: jest.fn(), getIndex: () => index, index, item })
        }
      />
    ),
  }
})

const mockUseAdminSectionDetail = useAdminSectionDetail as jest.MockedFunction<
  typeof useAdminSectionDetail
>

const NOT_FOUND_MESSAGE = 'Раздел не найден'

describe('<AdminSectionDetailScreen>', () => {
  test('renders the not-found state inside the lateral-only wrapper', async () => {
    mockUseAdminSectionDetail.mockReturnValue({
      isDeleting: false,
      isNotFound: true,
      isReordering: false,
      playlists: [],
      remove: jest.fn(),
      reorder: jest.fn(),
      section: null,
    })

    const { findByText, getByText } = await renderWithProviders(<AdminSectionDetailScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByText(NOT_FOUND_MESSAGE)).toBeTruthy()
  })
})

describe('<AdminSectionDetailScreen> web roving playlists list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves row and drag-handle stops, skips the list on Tab and follows the admin chain', async () => {
    const section = sectionsMocks.getSectionControllerFindOneResponseMock({
      description: 'Описание',
      title: 'Раздел',
    })
    const sourcePlaylist = section.playlists[0]
    if (!sourcePlaylist) throw new Error('section mock must carry a playlist')
    const playlists = [
      { ...sourcePlaylist, id: 'p1', title: 'Плейлист 1' },
      { ...sourcePlaylist, id: 'p2', title: 'Плейлист 2' },
    ]
    section.playlists = playlists
    mockUseAdminSectionDetail.mockReturnValue({
      isDeleting: false,
      isNotFound: false,
      isReordering: false,
      playlists,
      remove: jest.fn(),
      reorder: jest.fn(),
      section,
    })
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const renderTree = (probeVersion: number) => (
      <>
        <AdminSectionDetailScreen />
        <FocusChainProbe
          slot='pageAction'
          key={`page-action-${probeVersion}`}
          node={pageActionNode as unknown as ViewInstance}
        />
        <FocusChainProbe
          slot='miniPill'
          key={`mini-pill-${probeVersion}`}
          node={miniPillNode as unknown as ViewInstance}
        />
      </>
    )
    const { findByText, rerender } = await renderWithProviders(renderTree(1), { ctx })
    await findByText('Плейлист 1')
    await findByText('Плейлист 2')
    await rerender(renderTree(2))
    const dragHandles = screen.getAllByLabelText('Переместить плейлист')
    const firstDrag = dragHandles[0]
    if (!firstDrag) throw new Error('drag handle was not rendered')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Плейлист 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
    expect(firstDrag.props.tabIndex).toBe(-1)
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(-1)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(-1)
    expect(firstDrag.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(dragHandles[1]?.props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
      expect(firstDrag.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Плейлист 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
