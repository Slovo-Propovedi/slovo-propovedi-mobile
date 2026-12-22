import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { type LocalPlaylistData } from 'entities/playlist'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { MyPlaylistsDragList } from './MyPlaylistsDragList'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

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
        isActive: boolean
        item: unknown
      }) => React.ReactNode
    }) => (
      <FlatList
        {...props}
        renderItem={({ index, item }: { index: number; item: unknown }) =>
          renderItem({ drag: jest.fn(), getIndex: () => index, index, isActive: false, item })
        }
      />
    ),
  }
})

const ITEMS: LocalPlaylistData[] = [
  { id: 'a', sermonIds: [], sermons: [], title: 'Плейлист A' },
  { id: 'b', sermonIds: [], sermons: [], title: 'Плейлист B' },
]

describe('<MyPlaylistsDragList> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('keeps the list scroll host out of the web tab order and free of a UA outline', async () => {
    await renderWithProviders(
      <MyPlaylistsDragList
        items={ITEMS}
        isDraggingEnabled
        onDragEnd={jest.fn()}
        onPressItem={jest.fn()}
      />,
    )
    const list = screen.root?.queryAll(
      node => node.props?.contentContainerStyle != null && Array.isArray(node.props?.data),
    )[0]

    expect(list?.props.tabIndex).toBe(-1)
    expect(StyleSheet.flatten(list?.props.style)).toMatchObject({ outlineStyle: 'none' })
  })

  test('roves row, drag handle and delete stops, skips on Tab and follows the page chain', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const { findByText } = await renderWithProviders(
      <>
        <MyPlaylistsDragList
          items={ITEMS}
          isDraggingEnabled
          onDragEnd={jest.fn()}
          onPressItem={jest.fn()}
          onDeleteItem={jest.fn()}
        />
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    await findByText('Плейлист A')
    await findByText('Плейлист B')
    const dragHandles = screen.getAllByLabelText('Переместить плейлист')
    const deleteButtons = screen.getAllByLabelText('Удалить плейлист')
    const firstDrag = dragHandles[0]
    const firstDelete = deleteButtons[0]
    if (!firstDrag || !firstDelete) throw new Error('row controls were not rendered')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Плейлист B').props.style,
    )?.backgroundColor

    expect(findRowedElement('Плейлист A').props.tabIndex).toBe(0)
    expect(firstDrag.props.tabIndex).toBe(-1)
    expect(firstDelete.props.tabIndex).toBe(-1)
    expect(findRowedElement('Плейлист B').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Плейлист A').props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement('Плейлист A').props.style)?.backgroundColor,
    ).not.toBe(baseBackground)
    expect(StyleSheet.flatten(findRowedElement('Плейлист B').props.style)?.backgroundColor).toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(firstDrag.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowDown')
    expect(firstDelete.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Плейлист B').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист A').props.onFocus()
    })
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(deleteButtons[1]?.props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист A').props.onFocus()
    })
    for (let step = 0; step < 5; step += 1) await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист A').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист A').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Плейлист A').props.tabIndex).toBe(0)
      expect(firstDrag.props.tabIndex).toBe(-1)
      expect(firstDelete.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Плейлист A').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
