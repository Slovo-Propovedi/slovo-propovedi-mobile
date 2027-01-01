import { act, fireEvent, screen, within } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Dimensions, Platform, StyleSheet, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { createKeyDownEvent, createKeyEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { MenuDropdown } from './MenuDropdown'
import { type MenuItem } from './menuTypes'

const mockArrowFocusResult: {
  current: {
    menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  } | null
} = { current: null }

jest.mock('../../lib/arrow-group', () => {
  const actual = jest.requireActual('../../lib/arrow-group')

  return {
    ...actual,
    useMenuArrowFocus: (options: unknown) => {
      const result = actual.useMenuArrowFocus(options)
      mockArrowFocusResult.current = result

      return result
    },
  }
})

const mockIoniconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    Ionicons: (props: { name: string }) => {
      mockIoniconsSpy(props)
      return <Text>{props.name}</Text>
    },
  }
})

const ANCHOR = { height: 36, width: 44, x: 300, y: 500 }
const CONTENT_TEST_ID = 'menu-dropdown-content'
const DIVIDER_TEST_ID = 'menu-group-divider'
const GRID_SLOT_TEST_ID = 'menu-primary-grid-slot'
const SHARE_ICON = 'share-outline' as const
const SHARE_LABEL = 'Поделиться'

const defaultProps = {
  anchor: ANCHOR,
  items: [{ onPress: jest.fn(), text: 'Пункт' }] as MenuItem[],
  onClose: jest.fn(),
  visible: true,
}

const renderMenu = async (props?: Partial<React.ComponentProps<typeof MenuDropdown>>) =>
  renderWithProviders(<MenuDropdown {...defaultProps} {...props} />)

const measureMenu = async (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]
  await act(async () => {
    fireEvent(layoutView, 'layout', {
      nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } },
    })
  })
}

const getMenuStyle = (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]

  return StyleSheet.flatten(layoutView.props.style)
}

const getScrollContentStyle = (container: TestInstance) => {
  const scroll = container.queryAll(node => node.props.contentContainerStyle !== undefined, {
    includeSelf: true,
  })[0]
  if (!scroll) throw new Error('No menu scroll container found')

  return StyleSheet.flatten(scroll.props.contentContainerStyle)
}

const findScrollAncestor = (node: TestInstance) => {
  let current = node.parent
  while (current !== null) {
    if (current.props.contentContainerStyle !== undefined) return current
    current = current.parent
  }
  return null
}

const controlStyle = (label: string) => {
  const control = screen
    .getAllByRole('button')
    .find(button => within(button).queryByText(label) !== null)
  if (!control) throw new Error(`No menu control labelled ${label}`)

  return StyleSheet.flatten(control.props.style)
}

describe('<MenuDropdown>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders item text', async () => {
    await renderMenu()

    expect(screen.getByText('Пункт')).toBeTruthy()
  })

  test('renders multiple items', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
      ],
    })

    expect(screen.getByText('Первый')).toBeTruthy()
    expect(screen.getByText('Второй')).toBeTruthy()
  })

  test('renders icon when provided', async () => {
    await renderMenu({ items: [{ icon: 'trash-outline', onPress: jest.fn(), text: 'Пункт' }] })

    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'trash-outline' }))
  })

  test('accepts grouped items and primary actions alongside flat items', async () => {
    await renderMenu({
      groups: [[{ onPress: jest.fn(), subtitle: 'Подпись', text: 'Группа' }]],
      items: [{ onPress: jest.fn(), text: 'Пункт' }],
      primaryActions: [{ icon: SHARE_ICON, label: SHARE_LABEL, onPress: jest.fn() }],
    })

    expect(screen.getByText('Пункт')).toBeTruthy()
  })

  test('item press fires onPress and closes the menu', async () => {
    const onPress = jest.fn()
    const onClose = jest.fn()
    const { container } = await renderMenu({ items: [{ onPress, text: 'Пункт' }], onClose })

    await measureMenu(container)

    fireEvent.press(screen.getByText('Пункт'))

    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('disabled item does not fire onPress', async () => {
    const onPress = jest.fn()
    const { container } = await renderMenu({ items: [{ disabled: true, onPress, text: 'Пункт' }] })

    await measureMenu(container)

    const button = screen.getByRole('button')
    expect(button).toBeDisabled()

    fireEvent.press(screen.getByText('Пункт'))

    expect(onPress).not.toHaveBeenCalled()
  })

  test('uses the 28px menu corner radius', async () => {
    const { container } = await renderMenu()

    await measureMenu(container)

    expect(getMenuStyle(container)).toMatchObject({ borderRadius: 28 })
  })

  test('caps the menu width so long labels wrap instead of widening the surface', async () => {
    const { container } = await renderMenu()

    await measureMenu(container)

    expect(getMenuStyle(container)).toMatchObject({ maxWidth: 525 })
  })

  test('drops the edge vertical padding on the first and last rows', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
        { onPress: jest.fn(), text: 'Третий' },
      ],
    })

    expect(controlStyle('Первый')).toMatchObject({ paddingTop: 0, paddingVertical: 22 })
    expect(controlStyle('Второй')).toMatchObject({ paddingVertical: 22 })
    expect(controlStyle('Второй').paddingTop).toBeUndefined()
    expect(controlStyle('Третий')).toMatchObject({ paddingBottom: 0, paddingVertical: 22 })
  })

  test('drops only the edge side on two-line first and last rows', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), subtitle: 'Подпись', text: 'Первый' },
        { onPress: jest.fn(), subtitle: 'Подпись', text: 'Второй' },
      ],
    })

    expect(controlStyle('Первый')).toMatchObject({ paddingTop: 0, paddingVertical: 28 })
    expect(controlStyle('Второй')).toMatchObject({ paddingBottom: 0, paddingVertical: 28 })
  })

  test('caps the menu width at 70% of the screen width on a phone viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    })
    try {
      const { container } = await renderMenu()

      await measureMenu(container)

      expect(getMenuStyle(container)).toMatchObject({
        maxWidth: 273,
      })
    } finally {
      jest.restoreAllMocks()
    }
  })

  test('keeps the vertical edge inset inside the scroll content, not the outer container', async () => {
    const { container } = await renderMenu()

    expect(StyleSheet.flatten(screen.getByTestId(CONTENT_TEST_ID).props.style)).not.toHaveProperty(
      'paddingVertical',
    )
    expect(getScrollContentStyle(container)).toMatchObject({
      paddingBottom: 20,
      paddingTop: 20,
    })
  })

  test('placement below opens the menu under the anchor', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    })

    try {
      const { container } = await renderMenu({ placement: 'below' })

      await measureMenu(container)

      expect(getMenuStyle(container)).toMatchObject({ right: 30, top: 540 })
    } finally {
      jest.restoreAllMocks()
    }
  })

  test('threads anchorContentInset into the menu horizontal position', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    })

    try {
      const { container } = await renderMenu({ anchorContentInset: 16 })

      await measureMenu(container)

      // Base right on a 390px viewport is 30; the 16px glyph inset shifts it to 46.
      expect(getMenuStyle(container)).toMatchObject({ right: 46 })
    } finally {
      jest.restoreAllMocks()
    }
  })
})

describe('<MenuDropdown> primary actions, groups and subtitles', () => {
  const primaryAction = (label: string) => ({
    icon: 'share-outline' as const,
    label,
    onPress: jest.fn(),
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders primary action labels in the grid', async () => {
    await renderMenu({ primaryActions: [primaryAction(SHARE_LABEL)] })

    expect(screen.getByText(SHARE_LABEL)).toBeTruthy()
  })

  test('renders a divider below the primary grid and between the rows under it', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
      ],
      primaryActions: [primaryAction(SHARE_LABEL)],
    })

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('renders no divider when the grid has no rows below it', async () => {
    await renderMenu({ items: [], primaryActions: [primaryAction(SHARE_LABEL)] })

    expect(screen.queryByTestId(DIVIDER_TEST_ID)).toBeNull()
  })

  test('starts the grid at the container inset and keeps its divider spacing', async () => {
    await renderMenu({
      items: [{ onPress: jest.fn(), text: 'Первый' }],
      primaryActions: [primaryAction(SHARE_LABEL)],
    })

    // Grid is the first element: no tile top padding (container 20 is the edge
    // gap); its bottom 32 stays above the grid's divider. The row below the
    // grid keeps its interior top padding and drops only the bottom edge side.
    expect(controlStyle(SHARE_LABEL)).toMatchObject({ paddingBottom: 32, paddingTop: 0 })
    expect(controlStyle('Первый')).toMatchObject({ paddingBottom: 0, paddingVertical: 22 })
    expect(controlStyle('Первый').paddingTop).toBeUndefined()
  })

  test('drops the grid bottom padding when no rows follow it', async () => {
    await renderMenu({ items: [], primaryActions: [primaryAction(SHARE_LABEL)] })

    expect(controlStyle(SHARE_LABEL)).toMatchObject({ paddingBottom: 0, paddingTop: 0 })
  })

  test('scrolls the primary grid inside the scroll container with the shared vertical inset', async () => {
    const { container } = await renderMenu({
      items: [{ onPress: jest.fn(), text: 'Первый' }],
      primaryActions: [primaryAction(SHARE_LABEL)],
    })

    expect(screen.queryByTestId(GRID_SLOT_TEST_ID)).toBeNull()
    const grid = screen.getByTestId('menu-primary-grid')
    const scroll = findScrollAncestor(grid)
    expect(scroll).not.toBeNull()
    expect(findScrollAncestor(screen.getByText('Первый'))).toBe(scroll)
    expect(getScrollContentStyle(container)).toMatchObject({
      paddingBottom: 20,
      paddingTop: 20,
    })
  })

  test('scrolls a grid-only menu inside the scroll container with both edge insets', async () => {
    const { container } = await renderMenu({
      items: [],
      primaryActions: [primaryAction(SHARE_LABEL)],
    })

    expect(screen.queryByTestId(GRID_SLOT_TEST_ID)).toBeNull()
    const grid = screen.getByTestId('menu-primary-grid')
    expect(findScrollAncestor(grid)).not.toBeNull()
    expect(getScrollContentStyle(container)).toMatchObject({
      paddingBottom: 20,
      paddingTop: 20,
    })
  })

  test('truncates primary actions to three', async () => {
    await renderMenu({
      primaryActions: ['Первый', 'Второй', 'Третий', 'Четвёртый'].map(primaryAction),
    })

    expect(screen.getByText('Первый')).toBeTruthy()
    expect(screen.getByText('Третий')).toBeTruthy()
    expect(screen.queryByText('Четвёртый')).toBeNull()
  })

  test('primary action press fires onPress and closes the menu', async () => {
    const action = primaryAction(SHARE_LABEL)
    const onClose = jest.fn()
    const { container } = await renderMenu({ onClose, primaryActions: [action] })

    await measureMenu(container)
    await fireEvent.press(screen.getByText(SHARE_LABEL))

    expect(action.onPress).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('renders one divider between every adjacent pair of rows regardless of grouping', async () => {
    await renderMenu({
      groups: [
        [
          { onPress: jest.fn(), text: 'Первый' },
          { onPress: jest.fn(), text: 'Второй' },
        ],
        [{ onPress: jest.fn(), text: 'Третий' }],
      ],
      items: [],
    })

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('renders a single divider at a group boundary (no double dividers)', async () => {
    await renderMenu({
      groups: [[{ onPress: jest.fn(), text: 'Первый' }], [{ onPress: jest.fn(), text: 'Второй' }]],
      items: [],
    })

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(1)
  })

  test('renders N-1 dividers for N flat items', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
        { onPress: jest.fn(), text: 'Третий' },
      ],
    })

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('renders no divider for a single row', async () => {
    await renderMenu({ items: [{ onPress: jest.fn(), text: 'Пункт' }] })

    expect(screen.queryByTestId(DIVIDER_TEST_ID)).toBeNull()
  })

  test('draws the divider as a symmetric hairline in the theme text colour', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
      ],
    })

    const [divider] = screen.getAllByTestId(DIVIDER_TEST_ID)

    expect(divider).toHaveStyle({
      marginLeft: 20,
      marginRight: 20,
      opacity: 0.15,
    })
  })

  test('renders the item subtitle under the title', async () => {
    await renderMenu({
      items: [{ onPress: jest.fn(), subtitle: 'Подпись', text: 'Пункт' }],
    })

    expect(screen.getByText('Пункт')).toBeTruthy()
    expect(screen.getByText('Подпись')).toBeTruthy()
  })

  test('wraps grouped rows and primary tiles through their render wrappers', async () => {
    const renderItem = jest.fn((row: ReactElement) => row)
    const renderPrimaryAction = jest.fn((tile: ReactElement) => tile)
    const action = primaryAction(SHARE_LABEL)

    await renderMenu({
      groups: [[{ onPress: jest.fn(), text: 'Группа' }]],
      primaryActions: [action],
      renderItem,
      renderPrimaryAction,
    })

    expect(renderItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ text: 'Группа' }),
    )
    expect(renderPrimaryAction).toHaveBeenCalledWith(expect.anything(), action)
  })
})

describe('<MenuDropdown> web menu semantics', () => {
  test('marks items as menuitems on web', async () => {
    const { restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderMenu({ items: [{ onPress: jest.fn(), text: 'Пункт' }] })

      expect(screen.getByRole('menuitem', { name: 'Пункт' })).toBeTruthy()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})

describe('<MenuDropdown> web Escape handling', () => {
  test('Escape on web closes the menu via onClose', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape does not close the menu when visible is false', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose, visible: false })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not close the menu', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on native does not close the menu', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })
})

describe('<MenuDropdown> capped menu focus scroll', () => {
  const ITEMS: MenuItem[] = ['Первый', 'Второй', 'Третий', 'Последний'].map(text => ({
    onPress: jest.fn(),
    text,
  }))

  test('scrolls the last item into view when focus wraps to it in a height-capped menu', async () => {
    const dom = installFakeDom()
    Object.assign(dom.document.documentElement, { clientHeight: 500, clientWidth: 390 })
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 500,
      scale: 1,
      width: 390,
    })
    try {
      const { container } = await renderMenu({ items: ITEMS })
      await measureMenu(container)

      expect(getMenuStyle(container)).toMatchObject({ maxHeight: 492 })

      const nodes = ITEMS.map(() => ({
        focus: jest.fn(),
        scrollIntoView: jest.fn(),
      }))
      const menuNode = {
        contains: (target: unknown) => target === menuNode || nodes.includes(target as never),
        querySelectorAll: jest.fn(() => nodes),
      }
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.ref(menuNode as unknown as ViewInstance)
      })
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.onKeyDown(
          createKeyEvent({ key: 'ArrowUp', target: nodes[0] }),
        )
      })

      const last = nodes[nodes.length - 1]
      expect(last.focus).toHaveBeenCalledTimes(1)
      expect(last.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    } finally {
      restorePlatform.restore()
      dom.restore()
      jest.restoreAllMocks()
    }
  })
})
