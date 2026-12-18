import { act } from '@testing-library/react-native'
import { type ComponentType, type PropsWithChildren } from 'react'
import { View } from 'react-native'
import { createRoot } from 'test-renderer'

// react-native-web renders two tabbable focus brackets around every Modal (the
// focus trap's edges). While the modal is CLOSED they stay in the DOM as plain
// `tabIndex=0` `role=none` divs with no focus indication — dead stops the
// browser Tab order steps on (on /listen the ScenarioPickerModal put one
// between the tour button and the page content). This file pins the patched
// RNW behavior: the brackets exist only while the trap is active (the modal is
// open). RNW normalizes the ARIA `none` role to `presentation`.
jest.mock('react-native', () => jest.requireActual('react-native-web'))

// The CJS build assigns `module.exports = exports.default`, so the module itself
// is the component.
const ModalFocusTrap = jest.requireActual(
  'react-native-web/dist/cjs/exports/Modal/ModalFocusTrap',
) as ComponentType<PropsWithChildren<{ active: boolean }>>

const countFocusBrackets = async (active: boolean): Promise<number> => {
  const renderer = createRoot()
  await act(async () => {
    renderer.render(
      <ModalFocusTrap active={active}>
        <View testID='trap-content' />
      </ModalFocusTrap>,
    )
  })

  return renderer.container.queryAll(
    node =>
      typeof node !== 'string' &&
      node.type === 'div' &&
      node.props.role === 'presentation' &&
      node.props.tabIndex === 0,
  ).length
}

describe('RNW ModalFocusTrap focus brackets (web)', () => {
  test('a closed modal renders no tabbable focus brackets', async () => {
    expect(await countFocusBrackets(false)).toBe(0)
  })

  test('an open modal keeps its two focus-trap brackets', async () => {
    expect(await countFocusBrackets(true)).toBe(2)
  })
})
