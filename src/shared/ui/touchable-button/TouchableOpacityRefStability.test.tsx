import { render } from '@testing-library/react-native'
import { useCallback } from 'react'
import { Platform, Text, TouchableOpacity } from 'react-native'

// Guard for the patch-package patch of TouchableOpacity: the component must not
// recreate its Animated.View ref on every render. A fresh AnimatedProps node per
// render makes React detach/reattach every function ref on every commit, which
// turns any state-updating ref callback (e.g. the slider D-pad chain tracker)
// into an infinite nested-update loop ("Maximum update depth exceeded").
describe('TouchableOpacity stable function ref', () => {
  test('does not detach/reattach the ref on every render', async () => {
    let refInvocations = 0
    const RefProbe = () => {
      // The ref callback must be STABLE, exactly like the app's ref chains: the
      // churn must come from TouchableOpacity internals, not from a new ref identity.
      const tickOnRef = useCallback(() => {
        refInvocations += 1
      }, [])

      return (
        <TouchableOpacity ref={tickOnRef}>
          <Text>probe</Text>
        </TouchableOpacity>
      )
    }

    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { rerender } = await render(<RefProbe />)
      await rerender(<RefProbe />)
      await rerender(<RefProbe />)
    } finally {
      restorePlatform.restore()
    }

    expect(refInvocations).toBe(1)
  })
})
