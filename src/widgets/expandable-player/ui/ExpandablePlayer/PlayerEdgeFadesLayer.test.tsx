import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { getFlightEndOpacity } from '../../lib/getFlightEndOpacity'
import { PlayerEdgeFadesLayer } from './PlayerEdgeFadesLayer'

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')

  return { LinearGradient: () => <View /> }
})

const makeProgress = (value: number) => ({ value }) as unknown as SharedValue<number>

const findLayerOpacity = () =>
  screen.root
    ?.queryAll(node => {
      const flat = StyleSheet.flatten(node.props.style)

      return flat?.position === 'absolute' && typeof flat?.opacity === 'number'
    })
    .map(node => StyleSheet.flatten(node.props.style)?.opacity)[0]

const renderLayer = async (progress: SharedValue<number>) =>
  renderWithProviders(<PlayerEdgeFadesLayer progress={progress} />)

describe('<PlayerEdgeFadesLayer>', () => {
  test('mounts the edge fades hidden at rest and through the body of the flight', async () => {
    const progress = makeProgress(0)
    const { rerender } = await renderLayer(progress)

    expect(findLayerOpacity()).toBe(0)

    progress.value = 0.5
    await rerender(<PlayerEdgeFadesLayer progress={progress} />)
    expect(findLayerOpacity()).toBe(0)

    progress.value = 0.85
    await rerender(<PlayerEdgeFadesLayer progress={progress} />)
    expect(findLayerOpacity()).toBe(0)
  })

  test('ramps the edge fades in only at the end of the flight', async () => {
    const progress = makeProgress(0)
    const { rerender } = await renderLayer(progress)

    progress.value = 0.925
    await rerender(<PlayerEdgeFadesLayer progress={progress} />)
    expect(findLayerOpacity()).toBeCloseTo(getFlightEndOpacity(0.925), 10)
    expect(findLayerOpacity()).toBeCloseTo(0.5, 10)

    progress.value = 1
    await rerender(<PlayerEdgeFadesLayer progress={progress} />)
    expect(findLayerOpacity()).toBe(1)
  })
})
