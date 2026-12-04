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
// load and the display to be deliberate steps, so the local image only forwards
// both handlers.
jest.mock('expo-image', () => {
  const React = jest.requireActual('react')
  const { View: RNView } = jest.requireActual('react-native')
  const Image = (props: Record<string, unknown>) => React.createElement(RNView, props)

  return { __esModule: true, default: Image, Image }
})

const URI_STUB = 'https://example.com/image.jpg'
const PLACEHOLDER_TEST_ID = 'cover-blurhash'
const SQUARE = 1

// The deferred decode frame is a deliberate test step: hold the callbacks instead
// of letting the async render flush them, so the pre-frame state is observable.
let deferredFrames: FrameRequestCallback[] = []

const drawFirstFrame = async () =>
  act(async () => {
    const frames = deferredFrames
    deferredFrames = []
    frames.forEach(frame => frame(0))
  })

const coverElement = (props: Partial<React.ComponentProps<typeof CoverImage>> = {}) => (
  <CoverImage uri={URI_STUB} testID='cover' aspectRatio={SQUARE} {...props} />
)

const renderCover = async (props: Partial<React.ComponentProps<typeof CoverImage>> = {}) =>
  renderWithProviders(coverElement(props))

describe('<CoverImage> blurhash placeholder', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSlot.isGranted = false
    deferredFrames = []
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(frame => {
      deferredFrames.push(frame)
      return deferredFrames.length
    })
    jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the decoded blurhash under a cover that is still loading', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await drawFirstFrame()

    const placeholder = screen.getByTestId(PLACEHOLDER_TEST_ID)
    expect(placeholder.props.source.uri).toEqual(expect.stringContaining('data:image/png;base64,'))
    // Mirrors the real cover: the same `cover` fit, centered by absoluteFill.
    expect(placeholder.props.contentFit).toBe('cover')
    expect(placeholder.props.style[0]).toEqual(
      expect.objectContaining({ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }),
    )
    expect(screen.queryByTestId('cover')).toBeNull()
  })

  test('keeps the placeholder through the slot grant and drops it only after display', async () => {
    const view = await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await drawFirstFrame()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    mockSlot.isGranted = true
    await view.rerender(coverElement({ blurhash: BRAND_PLACEHOLDER_BLURHASH }))

    // The real image may load now, but nothing is painted yet.
    expect(screen.getByTestId('cover')).toBeTruthy()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    // `onLoad` is resource-ready, not a paint: the placeholder must survive it.
    await act(async () => fireEvent(screen.getByTestId('cover'), 'load'))
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    await act(async () => fireEvent(screen.getByTestId('cover'), 'display'))

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
    expect(mockSlot.loaded).toHaveBeenCalledTimes(1)
  })

  test('keeps the placeholder when a cached cover reports load before the first frame', async () => {
    // A remembered cover renders its image on the very first commit; its `onLoad`
    // (resource-ready from the cache) can beat the placeholder's deferred frame.
    mockSlot.isGranted = true

    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await act(async () => fireEvent(screen.getByTestId('cover'), 'load'))
    await drawFirstFrame()

    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()
    expect(mockSlot.loaded).toHaveBeenCalledTimes(1)
  })

  test('defers only the decode: skeleton on the first frame, placeholder on the next', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()

    await drawFirstFrame()

    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()
  })

  test('falls back to the skeleton when the placeholder image fails', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH })
    await drawFirstFrame()

    await act(async () => fireEvent(screen.getByTestId(PLACEHOLDER_TEST_ID), 'error'))

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('decodes a legacy cover once the container is measured', async () => {
    mockSlot.isGranted = true

    await renderCover({
      aspectRatio: undefined,
      blurhash: BRAND_PLACEHOLDER_BLURHASH,
      imageHeight: null,
      imageWidth: null,
    })
    await drawFirstFrame()

    // Without server dimensions or an explicit aspect there is nothing to decode.
    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()

    const container = screen.getByTestId('cover').parent
    if (!container) throw new Error('cover container not found')
    await act(async () =>
      fireEvent(container, 'layout', {
        nativeEvent: { layout: { height: 90, width: 160, x: 0, y: 0 } },
      }),
    )

    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()
  })

  test('clears the placeholder when an eager cover paints', async () => {
    await renderCover({ blurhash: BRAND_PLACEHOLDER_BLURHASH, eager: true })

    // Eager covers never take a queue slot, so the placeholder cannot hang on it.
    expect(screen.getByTestId('cover')).toBeTruthy()
    expect(screen.getByTestId(PLACEHOLDER_TEST_ID)).toBeTruthy()

    await act(async () => fireEvent(screen.getByTestId('cover'), 'display'))

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('keeps the plain skeleton without a blurhash', async () => {
    await renderCover()
    await drawFirstFrame()

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })

  test('falls back to the skeleton for a corrupt blurhash', async () => {
    await renderCover({ blurhash: 'not-a-blurhash' })
    await drawFirstFrame()

    expect(screen.queryByTestId(PLACEHOLDER_TEST_ID)).toBeNull()
  })
})
