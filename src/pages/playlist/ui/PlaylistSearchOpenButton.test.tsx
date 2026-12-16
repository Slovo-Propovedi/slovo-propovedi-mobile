import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, Text } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { DarkTheme, RADIUSES } from 'shared/ui/theme'
import { PlaylistSearchOpenButton } from './PlaylistSearchOpenButton'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

const mockFindNodeHandle = jest.fn<number, [unknown]>(() => 701)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const OPEN_SEARCH_LABEL = 'Открыть поиск'
const SEARCH_ICON = 'search'
const RING_WIDTH = 2

const mockIconProps = jest.fn()
const mockUseTheme = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    Ionicons: (props: { color?: string; name: string }) => {
      mockIconProps(props)

      return <MockText>{props.name}</MockText>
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

  test('stays invisible on a touch Android device while keyboard mode is disarmed', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { container, getByLabelText } = await renderButton()

      await act(async () => {
        fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
      })

      expect(getContentStyle(container).opacity).toBe(0)
    } finally {
      restorePlatform.restore()
    }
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
      // The shared FocusRing draws inside the button bounds (outside insets
      // clip on Android) and carries the full-round pill token (the platform
      // clamps it to half the height).
      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderRadius: RADIUSES.round,
        bottom: 0,
        left: 0,
        right: 0,
        top: 0,
      })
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

  test('reports focus so the page can scroll the search slot to the top', async () => {
    const onSearchFocus = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <PlaylistSearchOpenButton
        headerHeight={90}
        isVisible={false}
        onOpenSearch={jest.fn()}
        onSearchFocus={onSearchFocus}
      />,
    )

    await act(async () => {
      fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
    })

    expect(onSearchFocus).toHaveBeenCalledTimes(1)
  })

  test('owns the page search focus slot while collapsed and yields it when the pill opens', async () => {
    const Probe = () => {
      const target = useFocusTarget('pageSearch')

      return (
        <Text testID='page-search-probe'>{target === undefined ? 'none' : String(target)}</Text>
      )
    }
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { rerender } = await renderWithProviders(
        <>
          <PlaylistSearchOpenButton headerHeight={90} isVisible={false} onOpenSearch={jest.fn()} />
          <Probe />
        </>,
      )

      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('701')

      await rerender(
        <>
          <PlaylistSearchOpenButton isVisible headerHeight={90} onOpenSearch={jest.fn()} />
          <Probe />
        </>,
      )
      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('none')
    } finally {
      restorePlatform.restore()
    }
  })

  describe('initial TV focus', () => {
    let restorePlatform: (() => void) | undefined
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get')

    beforeEach(() => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
      isTvSpy.mockReturnValue(true)
    })

    afterEach(() => {
      restorePlatform?.()
      restorePlatform = undefined
      isTvSpy.mockReturnValue(false)
    })

    test('claims the initial TV focus while collapsed on a TV', async () => {
      const { getByLabelText } = await renderButton(false)

      expect(getByLabelText(OPEN_SEARCH_LABEL).props.hasTVPreferredFocus).toBe(true)
    })

    test('spends the focus claim once the button is focused', async () => {
      const { getByLabelText } = await renderButton(false)
      const button = getByLabelText(OPEN_SEARCH_LABEL)

      await act(async () => {
        fireEvent(button, 'focus')
      })

      expect(getByLabelText(OPEN_SEARCH_LABEL).props.hasTVPreferredFocus).toBe(false)
    })

    test('does not claim focus off TV', async () => {
      isTvSpy.mockReturnValue(false)
      const { getByLabelText } = await renderButton(false)

      expect(getByLabelText(OPEN_SEARCH_LABEL).props.hasTVPreferredFocus).not.toBe(true)
    })

    test('does not re-arm the focus claim when the pill closes', async () => {
      const { getByLabelText, rerender } = await renderWithProviders(
        <PlaylistSearchOpenButton headerHeight={90} isVisible={false} onOpenSearch={jest.fn()} />,
      )
      expect(getByLabelText(OPEN_SEARCH_LABEL).props.hasTVPreferredFocus).toBe(true)

      await act(async () => {
        rerender(<PlaylistSearchOpenButton isVisible headerHeight={90} onOpenSearch={jest.fn()} />)
      })
      await act(async () => {
        rerender(
          <PlaylistSearchOpenButton headerHeight={90} isVisible={false} onOpenSearch={jest.fn()} />,
        )
      })

      expect(getByLabelText(OPEN_SEARCH_LABEL).props.hasTVPreferredFocus).not.toBe(true)
    })

    test('draws its focus ring and focused pose on Android TV focus', async () => {
      const { container, getByLabelText } = await renderButton(false)

      await act(async () => {
        fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
      })

      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
      expect(getContentStyle(container).opacity).toBe(1)
    })
  })
})
