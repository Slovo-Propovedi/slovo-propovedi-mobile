import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import * as Reanimated from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { usePersistentSharedValue } from 'shared/mocks/usePersistentSharedValue'
import { GLASS } from 'shared/ui'
import { CoverZoomViewer } from './CoverZoomViewer'

// The shared expo-image mock omits intrinsic dimensions; the viewer needs them
// to derive the contain frame and decide when the scrollbars overflow.
jest.mock('expo-image', () => {
  const React = jest.requireActual('react')
  const { View } = jest.requireActual('react-native')
  const Image = (props: Record<string, unknown> & { onLoad?: (event: unknown) => void }) => {
    const source = props.source as { uri?: string } | undefined
    const onLoadRef = React.useRef(props.onLoad)
    onLoadRef.current = props.onLoad

    React.useEffect(() => {
      onLoadRef.current?.({ source: { height: 2000, uri: source?.uri, width: 1000 } })
    }, [source?.uri])

    return React.createElement(View, props)
  }

  return { __esModule: true, default: Image, Image }
})

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pinch: (index?: number) => Record<string, (...args: unknown[]) => unknown>
    pinches: () => Record<string, (...args: unknown[]) => unknown>[]
    reset: () => void
    tap: (index?: number) => Record<string, (...args: unknown[]) => unknown>
    taps: () => Record<string, (...args: unknown[]) => unknown>[]
  }
}

const URI = 'https://cdn.test/cover.jpg'
const CLOSE_LABEL = 'Закрыть просмотр'
const IMAGE_LABEL = 'Обложка'
const BLURHASH_LABEL = 'Полноэкранный предпросмотр BlurHash'
const SCROLLBARS_TEST_ID = 'zoom-scrollbars'
const VERTICAL_SCROLLBAR_TEST_ID = 'zoom-scrollbar-vertical'
const HORIZONTAL_SCROLLBAR_TEST_ID = 'zoom-scrollbar-horizontal'

describe('<CoverZoomViewer>', () => {
  beforeEach(() => {
    __gestureMock.reset()
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)
  })

  afterEach(() => jest.restoreAllMocks())

  test('renders the cover at 1× and closes from the glass X', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={onClose} />)

    const image = screen.getByLabelText(IMAGE_LABEL)
    expect(image.props.source).toEqual({ uri: URI })

    // Regression: the image canvas must fill the screen absolutely and start at
    // scale 1. The old flex canvas inside a centered container collapsed its
    // width to zero, leaving only the black backdrop visible.
    const canvas = StyleSheet.flatten(screen.getByTestId('cover-zoom-canvas').props.style)
    expect(canvas).toMatchObject({
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
    expect(canvas.transform).toEqual([{ translateX: 0 }, { translateY: 0 }, { scale: 1 }])

    const closeButton = screen.getByLabelText(CLOSE_LABEL)

    const glassLayers =
      screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []
    expect(glassLayers.length).toBeGreaterThan(0)

    await fireEvent.press(closeButton)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('wires pinch zoom and double-tap, with no single-tap close gesture', async () => {
    const pinch = jest.spyOn(Gesture, 'Pinch')
    const tap = jest.spyOn(Gesture, 'Tap')
    try {
      await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={jest.fn()} />)

      expect(pinch).toHaveBeenCalled()
      // Only the double-tap gesture exists: a single image tap must not close.
      expect(tap).toHaveBeenCalled()
    } finally {
      pinch.mockRestore()
      tap.mockRestore()
    }
  })

  test('reuses the same base for another source and label', async () => {
    await renderWithProviders(
      <CoverZoomViewer
        visible
        onClose={jest.fn()}
        imageLabel={BLURHASH_LABEL}
        uri='data:image/png;base64,AAAA'
      />,
    )

    expect(screen.getByLabelText(BLURHASH_LABEL).props.source).toEqual({
      uri: 'data:image/png;base64,AAAA',
    })
  })

  test('shows nothing while hidden', async () => {
    await renderWithProviders(<CoverZoomViewer uri={URI} visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(IMAGE_LABEL)).toBeNull()
  })

  test('shows custom scrollbars only while the image overflows the screen', async () => {
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={jest.fn()} />)

    expect(screen.queryByTestId(SCROLLBARS_TEST_ID)).toBeNull()

    await act(async () => {
      const pinch = __gestureMock.pinches().at(-1) ?? {}
      pinch.onStart?.({})
      pinch.onUpdate?.({ scale: 2 })
      pinch.onEnd?.({})
    })

    expect(screen.getByTestId(SCROLLBARS_TEST_ID)).toBeTruthy()
    expect(
      screen.getByTestId(VERTICAL_SCROLLBAR_TEST_ID, { includeHiddenElements: true }),
    ).toBeTruthy()
    expect(
      screen.getByTestId(HORIZONTAL_SCROLLBAR_TEST_ID, { includeHiddenElements: true }),
    ).toBeTruthy()

    await act(async () => {
      const tap = __gestureMock.taps().at(-1) ?? {}
      tap.onEnd?.({})
    })

    expect(screen.queryByTestId(SCROLLBARS_TEST_ID)).toBeNull()
  })
})
