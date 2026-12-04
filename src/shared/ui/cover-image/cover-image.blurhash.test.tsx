import { screen } from '@testing-library/react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from '../../brand'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { CoverImage } from './cover-image'

// Force the "waiting for a slot/loaded image" state for the whole file: the
// placeholder only exists while the real image is not on screen yet.
jest.mock('./useCoverLoadSlot', () => ({
  useCoverLoadSlot: () => ({ isGranted: false, loaded: jest.fn(), release: jest.fn() }),
}))

const URI_STUB = 'https://example.com/image.jpg'
const PLACEHOLDER_TEST_ID = 'cover-blurhash'
const SQUARE = 1

describe('<CoverImage> blurhash placeholder', () => {
  test('renders the decoded blurhash under a cover that is still loading', async () => {
    await renderWithProviders(
      <CoverImage
        uri={URI_STUB}
        testID='cover'
        aspectRatio={SQUARE}
        blurhash={BRAND_PLACEHOLDER_BLURHASH}
      />,
    )

    const placeholder = screen.getByTestId(PLACEHOLDER_TEST_ID)
    expect(placeholder.props.source.uri).toEqual(expect.stringContaining('data:image/png;base64,'))
    // Mirrors the real cover: the same `cover` fit, centered by absoluteFill.
    expect(placeholder.props.contentFit).toBe('cover')
    expect(placeholder.props.style[0]).toEqual(
      expect.objectContaining({ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }),
    )
    expect(screen.queryByTestId('cover')).toBeNull()
  })

  test('keeps the plain skeleton without a blurhash', async () => {
    await renderWithProviders(<CoverImage uri={URI_STUB} testID='cover' aspectRatio={SQUARE} />)

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('falls back to the skeleton for a corrupt blurhash', async () => {
    await renderWithProviders(
      <CoverImage uri={URI_STUB} testID='cover' aspectRatio={SQUARE} blurhash='not-a-blurhash' />,
    )

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })
})
