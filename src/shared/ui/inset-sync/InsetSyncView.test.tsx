import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { PixelRatio, StyleSheet, Text, View } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { type EdgeInsets } from '../layout/lib/insetsCachePersistence'
import { type InsetSyncViewProps } from './InsetSyncView'
import { type NativeInsetSyncViewProps, type PaddingInsets } from './types'

let mockInsets: EdgeInsets = { bottom: 0, left: 0, right: 0, top: 0 }
let mockInsetsHandler: NativeInsetSyncViewProps['onInsetsChanged']
let mockRenderCount = 0

jest.mock('../layout/lib/useOrientationInsets', () => ({
  useOrientationInsets: () => mockInsets,
}))

const WRAPPER_BACKGROUND = '#0f0f0f'

jest.mock('../theme/ThemeContext/useTheme', () => ({
  useTheme: () => ({ currentTheme: { background: WRAPPER_BACKGROUND } }),
}))

const paddingLabel = (paddingInsets?: PaddingInsets) =>
  paddingInsets
    ? `padding:${paddingInsets.top},${paddingInsets.left},${paddingInsets.right}`
    : 'no-padding'

const mockNativeView: ComponentType<NativeInsetSyncViewProps> = ({
  children,
  debugLogging,
  edges,
  onInsetsChanged,
  paddingInsets,
  style,
}) => {
  mockInsetsHandler = onInsetsChanged
  mockRenderCount += 1

  return (
    <View
      style={style}
      accessibilityLabel={`inset-sync-native:${String(debugLogging)}:${(edges ?? []).join('|')}:${paddingLabel(paddingInsets)}`}
    >
      {children}
    </View>
  )
}

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => mockNativeView,
}))

const mockRecordInsets = jest.fn()

jest.mock('../layout/lib/insetsCache', () => ({
  recordInsets: (...args: unknown[]) => mockRecordInsets(...args),
}))

// The native view is resolved once at module load, so the module is required
// inside the tests, after the mock above is in place.
const loadInsetSyncView = () =>
  jest.requireActual<{ InsetSyncView: ComponentType<InsetSyncViewProps> }>('./InsetSyncView')
    .InsetSyncView

// The native event is raw pixels; the wrapper's cache is a dp domain.
const PIXEL_RATIO = 2.625
const DEFAULT_NATIVE_LABEL = 'inset-sync-native:false:top|left|right:no-padding'

const withInsets = (insets: Partial<EdgeInsets>): EdgeInsets => ({
  bottom: 0,
  left: 0,
  right: 0,
  top: 0,
  ...insets,
})

const emitInsets = async (
  insets: PaddingInsets,
  frame = { frameHeight: 2400, frameWidth: 1080 },
) => {
  await act(async () => {
    mockInsetsHandler?.({ nativeEvent: { ...insets, ...frame } })
  })
}

const contentContainerStyle = (content: TestInstance) =>
  StyleSheet.flatten(content.parent?.props.style)

describe('<InsetSyncView>', () => {
  beforeEach(() => {
    mockInsets = withInsets({})
    mockInsetsHandler = undefined
    mockRenderCount = 0
    mockRecordInsets.mockClear()
    jest.spyOn(PixelRatio, 'get').mockReturnValue(PIXEL_RATIO)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('wraps the content in a single container inside the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView debugLogging>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const nativeView = getByLabelText('inset-sync-native:true:top|left|right:no-padding')
    const container = getByText('content').parent

    expect(container?.parent).toBe(nativeView)
    expect(contentContainerStyle(getByText('content'))).toMatchObject({ flex: 1 })
  })

  test('applies top, left and right to the native view by default', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      paddingLeft: 8,
      paddingRight: 0,
      paddingTop: 24,
    })
    // The single Yoga-managed child is a plain fill container: the native view
    // owns the padding, so the placement box is the padded content box.
    expect(contentContainerStyle(getByText('content'))).toMatchObject({ flex: 1 })
    expect(contentContainerStyle(getByText('content'))).not.toHaveProperty('paddingTop')
  })

  test('passes a custom edge selection to the native view and filters the padding', async () => {
    mockInsets = withInsets({ left: 8, right: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(
      StyleSheet.flatten(
        getByLabelText('inset-sync-native:false:left|right:no-padding').props.style,
      ),
    ).toMatchObject({ paddingLeft: 8, paddingRight: 8, paddingTop: 0 })
  })

  test('paints the theme background on the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // The wrapper owns the padded region and any transient strip vacated while
    // the insets catch up, so it must paint the same background as the screens.
    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      backgroundColor: WRAPPER_BACKGROUND,
    })
  })

  test('does not send the paddingInsets reference prop', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // The native placement box is computed from the dispatched insets and the
    // view's own size, so no committed-padding baseline crosses the bridge.
    expect(getByLabelText(DEFAULT_NATIVE_LABEL)).toBeTruthy()
  })

  test('converts the pixel event to dp before recording it in the cache', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitInsets({ left: 21, right: 10.5, top: 63 })

    expect(mockRecordInsets).toHaveBeenCalledWith(
      { bottom: 0, left: 21 / PIXEL_RATIO, right: 10.5 / PIXEL_RATIO, top: 63 / PIXEL_RATIO },
      1080 / PIXEL_RATIO,
      2400 / PIXEL_RATIO,
      'native-event',
    )
  })

  test('applies the event insets to the wrapper once they arrive', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitInsets({ left: 21, right: 10.5, top: 63 })

    // The event is frame-fresh and does not depend on the late JS dimensions,
    // so the wrapper pads with it as soon as it lands.
    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      paddingLeft: 8,
      paddingRight: 4,
      paddingTop: 24,
    })
  })

  test('keeps the event insets while the hook still reads stale dims', async () => {
    // A slow device emits the native event ~1 s before useWindowDimensions
    // flips, so the hook still returns the previous orientation's insets.
    mockInsets = withInsets({ left: 35.8, right: 49.5, top: 35.8 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitInsets({ left: 0, right: 0, top: 107.625 })

    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 41,
    })
  })

  test('clears the event insets once the hook catches up', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, rerender } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitInsets({ left: 21, right: 10.5, top: 63 })

    // The delayed hook now carries the same insets (its bottom edge differs but
    // the wrapper never pads it), so the event overlay is released.
    mockInsets = withInsets({ bottom: 48, left: 8, right: 4, top: 24 })
    await rerender(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // A later hook-only change applies normally: the event no longer masks it.
    mockInsets = withInsets({ bottom: 48, left: 8, right: 4, top: 30 })
    await rerender(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      paddingTop: 30,
    })
  })

  test('does not re-render on a repeated identical insets event', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    await emitInsets({ left: 0, right: 0, top: 24 })
    const rendersAfterFirstEvent = mockRenderCount

    await emitInsets({ left: 0, right: 0, top: 24 })

    expect(mockRenderCount).toBe(rendersAfterFirstEvent)
  })
})
