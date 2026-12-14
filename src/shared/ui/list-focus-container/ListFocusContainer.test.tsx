import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadFocusBindings'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { ListFocusContainer } from './ListFocusContainer'
import { useListFocusTargetId } from './listFocusTarget'

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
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

const createBindings = (
  nextFocus: {
    left?: number
    right?: number
    up?: number
  },
  { focusRestoreRequest = false }: { focusRestoreRequest?: boolean } = {},
): ListFocusContainerBindings => ({
  keyTarget: {
    focusable: true,
    focusRestoreRequest,
    hasTVPreferredFocus: false,
    nextFocusLeft: nextFocus.left,
    nextFocusRight: nextFocus.right,
    nextFocusUp: nextFocus.up,
    onBlur: jest.fn(),
    onFocus: jest.fn(),
    onPressIn: jest.fn(),
    onPressOut: jest.fn(),
  },
  onKeyDown: jest.fn(),
})

const mockedRequestNativeFocus = jest.mocked(requestNativeFocus)

describe('<ListFocusContainer>', () => {
  test('exposes the native header escape routes on the entry target', async () => {
    const bindings = createBindings({ left: 41, right: 43, up: 42 })

    const { container } = await render(
      <ListFocusContainer bindings={bindings}>
        <Text>row</Text>
      </ListFocusContainer>,
    )

    const target = container.queryAll(node => node.props.focusable === true)[0]
    expect(target?.props.nextFocusUp).toBe(42)
    expect(target?.props.nextFocusLeft).toBe(41)
    expect(target?.props.nextFocusRight).toBe(43)
  })

  test('exposes its native view id to descendants for explicit Down routing', async () => {
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockReturnValue(77)
    const bindings = createBindings({})

    const { getByTestId } = await render(
      <ListFocusContainer bindings={bindings}>
        <TargetProbe />
      </ListFocusContainer>,
    )

    expect(getByTestId('target-id')).toHaveTextContent('77')
  })

  test('requests native focus on the container when an exit restore is pending', async () => {
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockReturnValue(77)
    mockedRequestNativeFocus.mockClear()
    const bindings = createBindings({}, { focusRestoreRequest: true })

    await render(
      <ListFocusContainer bindings={bindings}>
        <Text>row</Text>
      </ListFocusContainer>,
    )

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).toHaveBeenCalledWith(mockFindNodeHandle.mock.calls[0][0])
  })

  test('does not request native focus without a pending restore', async () => {
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockReturnValue(77)
    mockedRequestNativeFocus.mockClear()
    const bindings = createBindings({})

    await render(
      <ListFocusContainer bindings={bindings}>
        <Text>row</Text>
      </ListFocusContainer>,
    )

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('leaves descendants without a target when the container has no key target', async () => {
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockReturnValue(77)
    const bindings: ListFocusContainerBindings = { onKeyDown: jest.fn() }

    const { getByTestId } = await render(
      <ListFocusContainer bindings={bindings}>
        <TargetProbe />
      </ListFocusContainer>,
    )

    expect(getByTestId('target-id')).toHaveTextContent('none')
    expect(mockFindNodeHandle).not.toHaveBeenCalled()
  })
})
