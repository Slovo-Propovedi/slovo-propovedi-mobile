import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadListFocusGate'
import { ListFocusContainer } from './ListFocusContainer'
import { useListFocusTargetId } from './listFocusTarget'

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const TargetProbe = () => {
  const targetId = useListFocusTargetId()

  return <Text testID='target-id'>{targetId === undefined ? 'none' : targetId}</Text>
}

const createBindings = (nextFocus: {
  left?: number
  right?: number
  up?: number
}): ListFocusContainerBindings => ({
  keyTarget: {
    focusable: true,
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
