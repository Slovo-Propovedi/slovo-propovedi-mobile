import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation.native'

describe('useSliderKeyboardNavigation (native)', () => {
  test('claims no keydown props', () => {
    const props = useSliderKeyboardNavigation({
      focusHandleRef: { current: null },
      isSuspended: () => false,
    })

    expect(props).toEqual({})
    expect(props.onKeyDown).toBeUndefined()
  })
})
