import { act, screen } from '@testing-library/react-native'
import { Platform, View } from 'react-native'
import { APP_ICON_URI as IMAGE_PLACEHOLDER } from '../../lib/app-icon'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { CoverImage } from './cover-image'

const URI_STUB = 'https://example.com/image.jpg'
const STORED_URI = 'https://minio.example.com/files/7e050797-10c8-4849-9dfb-103eac0472eb.jpg'
const PREVIEW_URI =
  'https://minio.example.com/files/thumbs/7e050797-10c8-4849-9dfb-103eac0472eb.webp'

describe('<CoverImage>', () => {
  test('renders and forwards source uri', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)

    const image = screen.getByTestId('cover')
    expect(image).toBeTruthy()
    expect(image.props.source).toEqual({ uri: URI_STUB })
    expect(image.props.cachePolicy).toBe('memory-disk')
    expect(image.props.contentFit).toBe('cover')
    expect(image.props.transition).toMatchObject({ duration: 200 })
  })

  test('skips the crossfade on a cache hit but keeps it for fresh loads', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)

    expect(screen.getByTestId('cover').props.transition).toEqual({
      duration: 200,
      skipOnCacheHit: 'all',
    })
  })

  test('forwards blurRadius to the native image', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' blurRadius={24} />)

    expect(screen.getByTestId('cover').props.blurRadius).toBe(24)
  })

  test('downscaling is on by default and can be disabled for a resize-stable cover', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)
    expect(screen.getByTestId('cover').props.allowDownscaling).toBe(true)

    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' allowDownscaling={false} />)
    expect(screen.getByTestId('cover').props.allowDownscaling).toBe(false)
  })

  test('a layout change keeps the same image instance and source object', async () => {
    const view = await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)
    const image = screen.getByTestId('cover')
    const source = image.props.source

    // Rotation simulation: the container reports a new aspect, the uri is the
    // same. The view must resize in place — no remount, no new source object.
    await view.rerender(
      <CoverImage
        uri={URI_STUB}
        testID='cover'
        aspectRatio={2}
        style={{ height: 200, width: 400 }}
      />,
    )

    expect(screen.getByTestId('cover')).toBe(image)
    expect(screen.getByTestId('cover').props.source).toBe(source)
  })

  test('forwards an explicit transition override', async () => {
    await renderWithProviders(<CoverImage transition={0} uri={URI_STUB} testID='cover' />)

    expect(screen.getByTestId('cover').props.transition).toBe(0)
  })

  test('falls back to IMAGE_PLACEHOLDER when uri is undefined', async () => {
    await renderWithProviders(<CoverImage testID='cover' />)

    const image = screen.getByTestId('cover')
    expect(image.props.source).toEqual({ uri: IMAGE_PLACEHOLDER })
  })

  test('sets loading=eager and priority=high when eager=true', async () => {
    await renderWithProviders(<CoverImage eager uri={URI_STUB} testID='cover' />)

    const image = screen.getByTestId('cover')
    expect(image.props.loading).toBe('eager')
    expect(image.props.priority).toBe('high')
  })

  test('sets loading=lazy and priority=low by default on native', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)

    const image = screen.getByTestId('cover')
    expect(image.props.loading).toBe('lazy')
    expect(image.props.priority).toBe('low')
  })

  test('sets loading=eager by default on web', async () => {
    const originalPlatform = Platform.OS
    Platform.OS = 'web'

    try {
      await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' />)

      expect(screen.getByTestId('cover').props.loading).toBe('eager')
    } finally {
      Platform.OS = originalPlatform
    }
  })

  test('renders children over the image on native', async () => {
    await renderWithProviders(
      <CoverImage uri={URI_STUB} testID='cover'>
        <View testID='child' />
      </CoverImage>,
    )

    expect(screen.getByTestId('child')).toBeTruthy()
  })

  test('renders children over the image on web', async () => {
    const originalPlatform = Platform.OS
    Platform.OS = 'web'

    try {
      await renderWithProviders(
        <CoverImage uri={URI_STUB} testID='cover'>
          <View testID='child' />
        </CoverImage>,
      )

      expect(screen.getByTestId('child')).toBeTruthy()
    } finally {
      Platform.OS = originalPlatform
    }
  })

  test('passes testID through', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='my-cover' />)

    expect(screen.getByTestId('my-cover')).toBeTruthy()
  })

  test('reports when the image is actually displayed', async () => {
    const onDisplay = jest.fn()

    await renderWithProviders(
      <CoverImage eager testID='cover' uri={URI_STUB} onDisplay={onDisplay} />,
    )

    expect(onDisplay).toHaveBeenCalledTimes(1)
  })

  test('shows the card-size preview of a stored cover', async () => {
    await renderWithProviders(<CoverImage testID='cover' uri={STORED_URI} />)

    expect(screen.getByTestId('cover').props.source).toEqual({ uri: PREVIEW_URI })
  })

  test('keeps the original for eager (player) covers', async () => {
    await renderWithProviders(<CoverImage eager testID='cover' uri={STORED_URI} />)

    expect(screen.getByTestId('cover').props.source).toEqual({ uri: STORED_URI })
  })

  test('falls back to the original when the preview fails to load', async () => {
    await renderWithProviders(<CoverImage testID='cover' uri={STORED_URI} />)

    await act(async () => screen.getByTestId('cover').props.onError())

    expect(screen.getByTestId('cover').props.source).toEqual({ uri: STORED_URI })
  })

  test('reports a load error after routing the fallback', async () => {
    const onError = jest.fn()

    await renderWithProviders(<CoverImage testID='cover' uri={STORED_URI} onError={onError} />)

    await act(async () => screen.getByTestId('cover').props.onError())

    expect(onError).toHaveBeenCalledTimes(1)
  })
})
