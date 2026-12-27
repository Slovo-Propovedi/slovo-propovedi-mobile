import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { BlurhashBackground } from './BlurhashBackground'

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'

const findImage = () => screen.root?.queryAll(node => 'source' in node.props)[0]

describe('<BlurhashBackground>', () => {
  test('hands the blurhash a stable source object across re-renders', async () => {
    const { rerender } = await renderWithProviders(
      <BlurhashBackground blurhash={BLURHASH} fallbackColor='#000' />,
    )
    const first = findImage()?.props.source

    await rerender(<BlurhashBackground blurhash={BLURHASH} fallbackColor='#000' />)
    const second = findImage()?.props.source

    // expo-image treats a recreated source object as a possible source change
    // and re-requests the bitmap, exposing the `fallbackColor` meanwhile.
    expect(first).toBeTruthy()
    expect(second).toBe(first)
  })

  test('keeps the decoded blurhash from re-requesting at a new view size', async () => {
    await renderWithProviders(<BlurhashBackground blurhash={BLURHASH} fallbackColor='#000' />)

    expect(findImage()?.props.allowDownscaling).toBe(false)
  })

  test('paints the theme fallback without a source for an invalid hash', async () => {
    await renderWithProviders(<BlurhashBackground blurhash='not a hash' fallbackColor='#123456' />)

    const image = findImage()

    expect(image?.props.source).toBeNull()
    expect(StyleSheet.flatten(image?.props.style)?.backgroundColor).toBe('#123456')
  })

  test('forwards load, display and error events so a backdrop can wait for the painted frame', async () => {
    const onLoad = jest.fn()
    const onDisplay = jest.fn()
    const onError = jest.fn()
    await renderWithProviders(
      <BlurhashBackground
        onLoad={onLoad}
        onError={onError}
        blurhash={BLURHASH}
        fallbackColor='#000'
        onDisplay={onDisplay}
      />,
    )

    const image = findImage()
    image?.props.onError?.({})

    // The expo-image mock reports the load and display after mount, like a real image.
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(onDisplay).toHaveBeenCalledTimes(1)
    expect(onError).toHaveBeenCalledTimes(1)
  })
})
