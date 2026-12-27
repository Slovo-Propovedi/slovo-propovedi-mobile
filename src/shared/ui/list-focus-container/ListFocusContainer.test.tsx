import { act } from '@testing-library/react-native'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadFocusBindings'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { ListFocusContainer } from './ListFocusContainer'
import { useListFocusTargetId } from './listFocusTarget'
import { useListFocusViewportMeasurement } from './listFocusViewport'

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('../../lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => true,
}))

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const TargetProbe = () => {
  const targetId = useListFocusTargetId()

  return <Text testID='target-id'>{targetId === undefined ? 'none' : targetId}</Text>
}

const MeasuredContainer = ({ bindings }: { bindings: ListFocusContainerBindings }) => {
  const { onLayout, viewport } = useListFocusViewportMeasurement()

  return (
    <ListFocusContainer bindings={bindings} viewport={viewport}>
      <View onLayout={onLayout} testID='list-viewport' />
    </ListFocusContainer>
  )
}

const MeasuredInsetContainer = ({
  bindings,
  horizontalInset,
  topInset,
}: {
  bindings: ListFocusContainerBindings
  horizontalInset: number
  topInset?: number
}) => {
  const { onLayout, viewport } = useListFocusViewportMeasurement(topInset, horizontalInset)

  return (
    <ListFocusContainer bindings={bindings} viewport={viewport}>
      <View onLayout={onLayout} testID='list-viewport' />
    </ListFocusContainer>
  )
}

const createBindings = (
  nextFocus: {
    down?: number
    left?: number
    right?: number
    up?: number
  },
  {
    focusRestoreRequest = false,
    showFocusRing = false,
  }: { focusRestoreRequest?: boolean; showFocusRing?: boolean } = {},
): ListFocusContainerBindings => ({
  keyTarget: {
    focusable: true,
    focusRestoreRequest,
    hasTVPreferredFocus: false,
    nextFocusDown: nextFocus.down,
    nextFocusLeft: nextFocus.left,
    nextFocusRight: nextFocus.right,
    nextFocusUp: nextFocus.up,
    onBlur: jest.fn(),
    onFocus: jest.fn(),
    onPressIn: jest.fn(),
    onPressOut: jest.fn(),
    showFocusRing,
  },
  onKeyDown: jest.fn(),
})

const mockedRequestNativeFocus = jest.mocked(requestNativeFocus)

const renderContainer = (bindings: ListFocusContainerBindings) =>
  renderWithProviders(
    <ListFocusContainer bindings={bindings}>
      <Text>row</Text>
    </ListFocusContainer>,
  )

const findFocusable = (container: { queryAll: (fn: (node: unknown) => boolean) => unknown[] }) =>
  container.queryAll(
    node => (node as { props?: { focusable?: unknown } }).props?.focusable === true,
  )[0] as { props: Record<string, unknown> } | undefined

const findCollapsableOptOut = (container: {
  queryAll: (fn: (node: unknown) => boolean) => unknown[]
}) =>
  container.queryAll(
    node => (node as { props?: { collapsable?: unknown } }).props?.collapsable === false,
  )

describe('<ListFocusContainer>', () => {
  beforeEach(() => {
    mockFindNodeHandle.mockReset()
    mockedRequestNativeFocus.mockClear()
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  const armRingModality = () => isKeyboardFocusAtom(getSharedTestCtx(), true)

  test('exposes the list role on the container in the web layout', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { container } = await renderContainer({ onKeyDown: jest.fn() })
      const list = container.queryAll(
        node => (node.props as { accessibilityRole?: string }).accessibilityRole === 'list',
      )

      expect(list).toHaveLength(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the container free of the list role on native', async () => {
    const { container } = await renderContainer({ onKeyDown: jest.fn() })
    const list = container.queryAll(
      node => (node.props as { accessibilityRole?: string }).accessibilityRole === 'list',
    )

    expect(list).toHaveLength(0)
  })

  test('exposes the native header escape routes and mini pill route on the entry target', async () => {
    const bindings = createBindings({ down: 44, left: 41, right: 43, up: 42 })

    const { container } = await renderContainer(bindings)

    const target = findFocusable(container)
    expect(target?.props.nextFocusUp).toBe(42)
    expect(target?.props.nextFocusDown).toBe(44)
    expect(target?.props.nextFocusLeft).toBe(41)
    expect(target?.props.nextFocusRight).toBe(43)
  })

  test('exposes its native view id to descendants for explicit Down routing', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const bindings = createBindings({})

    const { getByTestId } = await renderWithProviders(
      <ListFocusContainer bindings={bindings}>
        <TargetProbe />
      </ListFocusContainer>,
    )

    expect(getByTestId('target-id')).toHaveTextContent('77')
  })

  test('shows the container focus ring while the wrapper holds focus', async () => {
    armRingModality()
    const { queryByTestId } = await renderContainer(createBindings({}, { showFocusRing: true }))

    expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
  })

  test('draws no container ring while focus modality is disarmed (touch platform)', async () => {
    const { queryByTestId } = await renderContainer(createBindings({}, { showFocusRing: true }))

    expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('hides the container focus ring when the wrapper is not focused', async () => {
    armRingModality()
    const { queryByTestId } = await renderContainer(createBindings({}))

    expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('paints the focus ring around the list viewport bounds, not the wrapper', async () => {
    armRingModality()
    const bindings = createBindings({}, { showFocusRing: true })
    const { getByTestId } = await renderWithProviders(<MeasuredContainer bindings={bindings} />)

    await act(async () => {
      getByTestId('list-viewport').props.onLayout({
        nativeEvent: { layout: { height: 320, width: 600, x: 8, y: 120 } },
      })
    })

    const ringStyle = StyleSheet.flatten(getByTestId(FOCUS_RING_TEST_ID).props.style)
    expect(ringStyle).toMatchObject({ height: 320, left: 8, top: 120, width: 600 })
    expect(ringStyle.right).toBeUndefined()
    expect(ringStyle.bottom).toBeUndefined()
  })

  test('insets the focus ring frame horizontally inside the measured viewport', async () => {
    armRingModality()
    const bindings = createBindings({}, { showFocusRing: true })
    const { getByTestId } = await renderWithProviders(
      <MeasuredInsetContainer topInset={40} horizontalInset={4} bindings={bindings} />,
    )

    await act(async () => {
      getByTestId('list-viewport').props.onLayout({
        nativeEvent: { layout: { height: 320, width: 600, x: 8, y: 120 } },
      })
    })

    const ringStyle = StyleSheet.flatten(getByTestId(FOCUS_RING_TEST_ID).props.style)
    expect(ringStyle).toMatchObject({ height: 280, left: 12, top: 160, width: 592 })
  })

  test('accepts its own native focus event and ignores a bubbled descendant focus', async () => {
    mockFindNodeHandle.mockImplementation(node => (typeof node === 'number' ? node : 77))
    const bindings = createBindings({})
    const onFocus = bindings.keyTarget?.onFocus as jest.Mock
    const { container } = await renderContainer(bindings)
    const target = findFocusable(container) as { props: { onFocus: (event: unknown) => void } }

    await act(async () => {
      target.props.onFocus({ nativeEvent: { target: 99 } })
    })
    expect(onFocus).not.toHaveBeenCalled()

    await act(async () => {
      target.props.onFocus({ nativeEvent: { target: 77 } })
    })
    expect(onFocus).toHaveBeenCalledTimes(1)
  })

  test('ignores a bubbled descendant blur', async () => {
    mockFindNodeHandle.mockImplementation(node => (typeof node === 'number' ? node : 77))
    const bindings = createBindings({})
    const onBlur = bindings.keyTarget?.onBlur as jest.Mock
    const { container } = await renderContainer(bindings)
    const target = findFocusable(container) as { props: { onBlur: (event: unknown) => void } }

    await act(async () => {
      target.props.onBlur({ nativeEvent: { target: 99 } })
    })
    expect(onBlur).not.toHaveBeenCalled()

    await act(async () => {
      target.props.onBlur({ nativeEvent: { target: 77 } })
    })
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  test('requests native focus after the native commit when an exit restore is pending', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const bindings = createBindings({}, { focusRestoreRequest: true })

    await renderContainer(bindings)

    // The wrapper's own focusable prop must land natively before the restore
    // request moves focus, otherwise the demoted row keeps native focus.
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 30))
    })
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).toHaveBeenCalledWith(mockFindNodeHandle.mock.calls[0][0])
  })

  test('requests native focus on the container when requestFocus is set', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const bindings = createBindings({})

    await renderWithProviders(
      <ListFocusContainer requestFocus bindings={bindings}>
        <Text>row</Text>
      </ListFocusContainer>,
    )
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 30))
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
  })

  test('hands an exit restore to the custom restore target instead of the wrapper', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const onRestoreFocus = jest.fn()
    const bindings = createBindings({}, { focusRestoreRequest: true })

    await renderWithProviders(
      <ListFocusContainer bindings={bindings} onRestoreFocus={onRestoreFocus}>
        <Text>row</Text>
      </ListFocusContainer>,
    )
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 30))
    })

    expect(onRestoreFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('suppresses the declarative preferred focus when a custom restore owns focus', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const bindings = createBindings({})
    if (bindings.keyTarget === undefined) throw new Error('expected a key target')
    bindings.keyTarget.hasTVPreferredFocus = true

    const withOverride = await renderWithProviders(
      <ListFocusContainer bindings={bindings} onRestoreFocus={jest.fn()}>
        <Text>row</Text>
      </ListFocusContainer>,
    )
    expect(findFocusable(withOverride.container)?.props.hasTVPreferredFocus).toBe(false)

    const withoutOverride = await renderWithProviders(
      <ListFocusContainer bindings={bindings}>
        <Text>row</Text>
      </ListFocusContainer>,
    )
    expect(findFocusable(withoutOverride.container)?.props.hasTVPreferredFocus).toBe(true)
  })

  test('does not request native focus without a pending restore', async () => {
    await renderContainer(createBindings({}))
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 30))
    })
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('leaves descendants without a target when the container has no key target', async () => {
    mockFindNodeHandle.mockReturnValue(77)
    const bindings: ListFocusContainerBindings = { onKeyDown: jest.fn() }

    const { getByTestId } = await renderWithProviders(
      <ListFocusContainer bindings={bindings}>
        <TargetProbe />
      </ListFocusContainer>,
    )

    expect(getByTestId('target-id')).toHaveTextContent('none')
    expect(mockFindNodeHandle).not.toHaveBeenCalled()
  })

  test('forwards the GestureDetector collapsable opt-out to its root view', async () => {
    const plain = await renderWithProviders(
      <ListFocusContainer collapsable={false} bindings={{ onKeyDown: jest.fn() }}>
        <Text>row</Text>
      </ListFocusContainer>,
    )
    const gated = await renderWithProviders(
      <ListFocusContainer collapsable={false} bindings={createBindings({})}>
        <Text>row</Text>
      </ListFocusContainer>,
    )

    expect(findCollapsableOptOut(plain.container)).toHaveLength(1)
    expect(findCollapsableOptOut(gated.container)).toHaveLength(1)
  })
})
