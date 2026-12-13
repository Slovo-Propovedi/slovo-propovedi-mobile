import { act, fireEvent } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PlaylistSearchOpenButton } from './PlaylistSearchOpenButton'

const OPEN_SEARCH_LABEL = 'Открыть поиск'
const SEARCH_ICON = 'search'
const RING_WIDTH = 2

const mockIconProps = jest.fn()
const mockUseTheme = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    Ionicons: (props: { color?: string; name: string }) => {
      mockIconProps(props)

      return <Text>{props.name}</Text>
    },
  }
})

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

const renderButton = async (isVisible = false) =>
  renderWithProviders(
    <PlaylistSearchOpenButton headerHeight={90} isVisible={isVisible} onOpenSearch={jest.fn()} />,
  )

const getContentStyle = (container: Awaited<ReturnType<typeof renderButton>>['container']) => {
  const [content] = container.queryAll(
    node => StyleSheet.flatten(node.props.style)?.opacity !== undefined,
  )
  if (!content) throw new Error('expected the open-search button content')

  return StyleSheet.flatten(content.props.style)
}

const getRingStyle = (container: Awaited<ReturnType<typeof renderButton>>['container']) => {
  const [ring] = container.queryAll(
    node => StyleSheet.flatten(node.props.style)?.borderWidth === RING_WIDTH,
  )
  if (!ring) throw new Error('expected the focus ring')

  return StyleSheet.flatten(ring.props.style)
}

describe('<PlaylistSearchOpenButton>', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    mockIconProps.mockClear()
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
  })

  test('is invisible while unfocused but keeps the pill slot', async () => {
    const { container, getByLabelText } = await renderButton()

    expect(getContentStyle(container).opacity).toBe(0)
    expect(mockIconProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: DarkTheme.primary, name: SEARCH_ICON }),
    )
    expect(StyleSheet.flatten(getByLabelText(OPEN_SEARCH_LABEL).props.style)).toMatchObject({
      left: 0,
      position: 'absolute',
      right: 0,
    })
  })

  test('becomes visible with the primary ring when it takes web keyboard focus', async () => {
    const { container, getByLabelText } = await renderButton()

    await act(async () => {
      fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
    })

    expect(getContentStyle(container).opacity).toBe(1)
    expect(getRingStyle(container)).toMatchObject({
      borderColor: DarkTheme.primary,
      borderWidth: RING_WIDTH,
    })
    expect(mockIconProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: DarkTheme.primary, name: SEARCH_ICON }),
    )
  })

  test('stays invisible when a mouse click focuses it', async () => {
    const ctx = getSharedTestCtx()
    const { container, getByLabelText } = await renderButton()

    // The pointer event precedes the focus it causes on the web.
    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })
    await act(async () => {
      fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
    })

    expect(getContentStyle(container).opacity).toBe(0)
  })

  test('appears once the keyboard takes over the already focused button', async () => {
    const ctx = getSharedTestCtx()
    const { container, getByLabelText } = await renderButton()

    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })
    await act(async () => {
      fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
    })
    expect(getContentStyle(container).opacity).toBe(0)

    await act(async () => {
      isKeyboardFocusAtom(ctx, true)
    })

    expect(getContentStyle(container).opacity).toBe(1)
  })

  test('goes invisible again on blur', async () => {
    const { container, getByLabelText } = await renderButton()
    const button = getByLabelText(OPEN_SEARCH_LABEL)

    await act(async () => {
      fireEvent(button, 'focus')
    })
    expect(getContentStyle(container).opacity).toBe(1)

    await act(async () => {
      fireEvent(button, 'blur')
    })

    expect(getContentStyle(container).opacity).toBe(0)
  })

  test('shows the same focused pose on an Android D-pad platform', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { container, getByLabelText } = await renderButton()
      const button = getByLabelText(OPEN_SEARCH_LABEL)

      expect(button.props.focusable).toBe(true)
      await act(async () => {
        fireEvent(button, 'focus')
      })

      expect(getContentStyle(container).opacity).toBe(1)
      expect(getRingStyle(container).borderColor).toBe(DarkTheme.primary)
    } finally {
      restorePlatform.restore()
    }
  })

  test('leaves the tab order while the pill is revealed', async () => {
    const { getByLabelText } = await renderButton(true)

    const button = getByLabelText(OPEN_SEARCH_LABEL)
    expect(button.props.tabIndex).toBe(-1)
    expect(button.props.focusable).toBe(false)
  })

  test('presses reveal the pill', async () => {
    const onOpenSearch = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <PlaylistSearchOpenButton headerHeight={90} isVisible={false} onOpenSearch={onOpenSearch} />,
    )

    fireEvent.press(getByLabelText(OPEN_SEARCH_LABEL))

    expect(onOpenSearch).toHaveBeenCalledTimes(1)
  })
})
