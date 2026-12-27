import { act, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { ExpandFlightScope } from './ExpandFlightScope'

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const layoutRoot = async () => {
  const root = screen.root?.queryAll(node => typeof node.props.onLayout === 'function')[0]
  if (!root) throw new Error('scope root was not rendered')
  await act(async () => {
    root.props.onLayout({ nativeEvent: { layout: { height: 800, width: 400, x: 0, y: 0 } } })
  })
}

describe('<ExpandFlightScope>', () => {
  test('fires the post-attach tick once per mount (cold start and re-attach after remount)', async () => {
    const onAttach = jest.fn()
    const { rerender } = await renderWithProviders(
      <ExpandFlightScope key='a' onAttach={onAttach} geometry={makeGeometry()}>
        <Text>player</Text>
      </ExpandFlightScope>,
    )

    await layoutRoot()
    await layoutRoot()
    expect(onAttach).toHaveBeenCalledTimes(1)

    // A recovery-key change remounts the scope: its attach layout ticks again.
    await rerender(
      <ExpandFlightScope key='b' onAttach={onAttach} geometry={makeGeometry()}>
        <Text>player</Text>
      </ExpandFlightScope>,
    )
    await layoutRoot()
    expect(onAttach).toHaveBeenCalledTimes(2)
  })
})
