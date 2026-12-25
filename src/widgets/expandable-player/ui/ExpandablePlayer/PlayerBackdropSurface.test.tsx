import { act, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { getBackdropCrossfadeOpacity } from '../../lib/getBackdropCrossfadeOpacity'
import { BlurhashBackground } from './BlurhashBackground'
import { PlayerBackdropSurface } from './PlayerBackdropSurface'

jest.mock('./BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
const NEXT_BLURHASH = 'LKO2?wKcjK'
const SCRIM_COLOR = 'rgba(0, 0, 0, 0.3)'
const FALLBACK = '#123456'

const lastBackdropProps = () => jest.mocked(BlurhashBackground).mock.calls.at(-1)?.[0]

const settleLastBackdrop = async () => {
  await act(async () => {
    lastBackdropProps()?.onDisplay?.()
  })
}

const findScrim = () =>
  screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === SCRIM_COLOR,
  )[0]

const findHiddenBackdrop = () =>
  screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.opacity === 0)[0]

describe('<PlayerBackdropSurface>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('paints nothing until the blurhash decodes so no surface slab covers the backdrop behind', async () => {
    await renderWithProviders(
      <PlayerBackdropSurface blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )

    expect(findScrim()).toBeUndefined()
    expect(findHiddenBackdrop()).toBeTruthy()
    expect(lastBackdropProps()).toEqual(
      expect.objectContaining({ blurhash: BLURHASH, fallbackColor: FALLBACK }),
    )
    expect(typeof lastBackdropProps()?.onDisplay).toBe('function')
  })

  test('stays transparent after resource load until the blurhash is actually displayed', async () => {
    await renderWithProviders(
      <PlayerBackdropSurface blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )

    await act(async () => {
      lastBackdropProps()?.onLoad?.()
    })

    expect(findScrim()).toBeUndefined()
    expect(findHiddenBackdrop()).toBeTruthy()
  })

  test('paints the scrim together with the decoded artwork once the blurhash is displayed', async () => {
    await renderWithProviders(
      <PlayerBackdropSurface blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )

    await settleLastBackdrop()

    expect(findScrim()).toBeTruthy()
    expect(findHiddenBackdrop()).toBeUndefined()
  })

  test('drives the blurhash opacity from the expand crossfade after decode', async () => {
    const progress = { value: 0.3 } as unknown as SharedValue<number>
    await renderWithProviders(
      <PlayerBackdropSurface progress={progress} blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )

    await settleLastBackdrop()

    const opacities = (
      screen.root?.queryAll(node => {
        const opacity = StyleSheet.flatten(node.props.style)?.opacity

        return typeof opacity === 'number' && opacity > 0
      }) ?? []
    ).map(node => StyleSheet.flatten(node.props.style)?.opacity)

    expect(opacities).toContain(getBackdropCrossfadeOpacity(progress.value))
  })

  test('paints the surface fallback and scrim immediately without a valid hash', async () => {
    await renderWithProviders(<PlayerBackdropSurface blurhash={null} fallbackColor={FALLBACK} />)

    expect(findScrim()).toBeTruthy()
    expect(findHiddenBackdrop()).toBeUndefined()
  })

  test('paints the fallback for an invalid hash without waiting for a decode', async () => {
    await renderWithProviders(
      <PlayerBackdropSurface blurhash='not a hash' fallbackColor={FALLBACK} />,
    )

    expect(findScrim()).toBeTruthy()
    expect(findHiddenBackdrop()).toBeUndefined()
  })

  test('waits for a fresh decode when the blurhash changes', async () => {
    const { rerender } = await renderWithProviders(
      <PlayerBackdropSurface blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )
    await settleLastBackdrop()

    await rerender(<PlayerBackdropSurface blurhash={NEXT_BLURHASH} fallbackColor={FALLBACK} />)

    expect(findScrim()).toBeUndefined()
    expect(findHiddenBackdrop()).toBeTruthy()

    await settleLastBackdrop()

    expect(findScrim()).toBeTruthy()
  })

  test('settles to the fallback when the blurhash fails to decode', async () => {
    await renderWithProviders(
      <PlayerBackdropSurface blurhash={BLURHASH} fallbackColor={FALLBACK} />,
    )

    await act(async () => {
      lastBackdropProps()?.onError?.()
    })

    expect(findScrim()).toBeTruthy()
    expect(findHiddenBackdrop()).toBeUndefined()
  })
})
