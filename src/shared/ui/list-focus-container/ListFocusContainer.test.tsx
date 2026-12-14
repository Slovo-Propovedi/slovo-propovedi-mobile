import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadListFocusGate'
import { ListFocusContainer } from './ListFocusContainer'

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
})
