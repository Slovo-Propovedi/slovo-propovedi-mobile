import { fireEvent, render, screen, within } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { GLASS } from './glass'
import { GlassIsland } from './GlassIsland'

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')

  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const HOST_MARGIN = 11
const ISLAND_CONTENT = 'island content'

const findHost = () => {
  const candidate =
    screen.root?.queryAll(
      instance => StyleSheet.flatten(instance.props.style)?.marginTop === HOST_MARGIN,
    )[0] ?? screen.root

  if (!candidate) throw new Error('island host not found')

  return candidate
}

const findBlurs = () =>
  screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []

const renderIsland = async (onPress?: () => void) =>
  render(
    <GlassIsland isLight onPress={onPress} hostStyle={{ marginTop: HOST_MARGIN }}>
      <Text>{ISLAND_CONTENT}</Text>
    </GlassIsland>,
  )

describe('<GlassIsland>', () => {
  test('renders one glass surface behind its children', async () => {
    await renderIsland()

    expect(findBlurs()).toHaveLength(1)
    expect(within(findHost()).getByText(ISLAND_CONTENT)).toBeTruthy()
  })

  test('composes host, shared slot and animated styles on the host', async () => {
    await render(
      <GlassIsland isLight animatedStyle={{ opacity: 0.5 }} hostStyle={{ marginTop: HOST_MARGIN }}>
        <Text>{ISLAND_CONTENT}</Text>
      </GlassIsland>,
    )

    expect(StyleSheet.flatten(findHost()?.props.style)).toMatchObject({
      marginTop: HOST_MARGIN,
      opacity: 0.5,
    })
  })

  test('applies the shell style to the glass surface only, leaving the host content opaque', async () => {
    await render(
      <GlassIsland isLight glassStyle={{ opacity: 0.25 }} hostStyle={{ marginTop: HOST_MARGIN }}>
        <Text>{ISLAND_CONTENT}</Text>
      </GlassIsland>,
    )

    const host = findHost()
    expect(StyleSheet.flatten(host?.props.style)?.opacity).toBeUndefined()
    const shell =
      screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.opacity === 0.25)[0] ??
      null

    if (!shell) throw new Error('glass shell wrapper was not rendered')
    expect(findBlurs()).toHaveLength(1)
    expect(within(shell).queryByText(ISLAND_CONTENT)).toBeNull()
    expect(within(host).getByText(ISLAND_CONTENT)).toBeTruthy()
  })

  test('calls onPress from the pressable host', async () => {
    const onPress = jest.fn()
    await renderIsland(onPress)

    await fireEvent.press(screen.getByRole('button'))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('exposes the pressable host as a button by default', async () => {
    await renderIsland(jest.fn())

    expect(screen.getByRole('button')).toBeTruthy()
  })
})
