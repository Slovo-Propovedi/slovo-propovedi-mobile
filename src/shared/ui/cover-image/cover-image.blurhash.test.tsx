import { act, fireEvent, screen } from '@testing-library/react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from '../../brand'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { CoverImage } from './cover-image'

const mockSlot = {
  isGranted: false,
  loaded: jest.fn(),
  release: jest.fn(),
}

jest.mock('./useCoverLoadSlot', () => ({
  useCoverLoadSlot: () => mockSlot,
}))

// The shared expo-image mock reports `onLoad` by itself; these tests need the
// paint to be a deliberate step, so the local image only forwards the handler.
jest.mock('expo-image', () => {
  const React = jest.requireActual('react')
  const { View: RNView } = jest.requireActual('react-native')
  const Image = (props: Record<string, unknown>) => React.createElement(RNView, props)

  return { __esModule: true, default: Image, Image }
})

const URI_STUB = 'https://example.com/image.jpg'
const PLACEHOLDER_TEST_ID = 'cover-blurhash'
const SQUARE = 1

const coverElement = (props: Partial<React.ComponentProps<typeof CoverImage>> = {}) => (
  <CoverImage uri={URI_STUB} testID='cover' aspectRatio={SQUARE} {...props} />
)

const renderCover = async (props: Partial<React.ComponentProps<typeof CoverImage>> = {}) =>
  renderWithProviders(coverElement(props))

// Lazy covers decode their placeholder one frame after mount.
const flushFirstFrame = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })

describe('<CoverImage> blurhash placeholder', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSlot.isGranted = false
  })

  test('renders the decoded blurhash under a cover that is still loading', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await flushFirstFrame()

    const placeholder = screen.getByTestId(PLACEHOLDER_TEST_ID)
    expect(placeholder.props.source.uri).toEqual(expect.stringContaining('data:image/png;base64,'))
    // Mirrors the real cover: the same `cover` fit, centered by absoluteFill.
    expect(placeholder.props.contentFit).toBe('cover')
    expect(placeholder.props.style[0]).toEqual(
      expect.objectContaining({ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }),
    )
    expect(screen.queryByTestId('cover')).toBeNull()
  })

  test('keeps the placeholder through the slot grant and drops it only after paint', async () => {
    const view = await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await flushFirstFrame()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    mockSlot.isGranted = true
    await view.rerender(coverElement({ blurhash: BRAND_PLACEHOLDER_BLURHASH }))

    // The real image may load now, but nothing is painted yet.
    expect(screen.getByTestId('cover')).toBeTruthy()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    await act(async () => fireEvent(screen.getByTestId('cover'), 'load'))

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
    expect(mockSlot.loaded).toHaveBeenCalledTimes(1)
  })

  test('clears the placeholder when an eager cover paints', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH, eager: true })

    // Eager covers never take a queue slot, so the placeholder cannot hang on it.
    expect(screen.getByTestId('cover')).toBeTruthy()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    await act(async () => fireEvent(screen.getByTestId('cover'), 'load'))

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('keeps the plain skeleton without a blurhash', async () => {
    await renderCover()
    await flushFirstFrame()

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('falls back to the skeleton for a corrupt blurhash', async () => {
    await renderCover({ blurhash: 'not-a-blurhash' })
    await flushFirstFrame()

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })
})
