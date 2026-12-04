import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { DeviceEventEmitter, PixelRatio, StyleSheet, Text, View } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { type EdgeInsets } from '../layout/lib/insetsCachePersistence'
import { INSET_SYNC_EVENT_NAME } from './events'
import { type InsetSyncViewProps } from './InsetSyncView'
import {
  type NativeInsetsPayload,
  type NativeInsetSyncViewProps,
  type PaddingInsets,
} from './types'

let mockInsets: EdgeInsets = { bottom: 0, left: 0, right: 0, top: 0 }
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
  paddingInsets,
  style,
}) => {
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
const DEFAULT_NATIVE_LABEL = 'inset-sync-native:false:top|left|right:padding:0,0,0'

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
    DeviceEventEmitter.emit(INSET_SYNC_EVENT_NAME, {
      ...insets,
      ...frame,
    } satisfies NativeInsetsPayload)
  })
}

const contentContainerStyle = (content: TestInstance) =>
  StyleSheet.flatten(content.parent?.props.style)

describe('<InsetSyncView>', () => {
  beforeEach(() => {
    mockInsets = withInsets({})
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

    const nativeView = getByLabelText('inset-sync-native:true:top|left|right:padding:0,0,0')
    const container = getByText('content').parent

    expect(container?.parent).toBe(nativeView)
    expect(contentContainerStyle(getByText('content'))).toMatchObject({ flex: 1 })
  })

  test('keeps the top, left and right in the committed Yoga domain on the native path', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const style = StyleSheet.flatten(
      getByLabelText('inset-sync-native:false:top|left|right:padding:63,21,0').props.style,
    )
    // Yoga measures the content at the inset edge, so the laterals are part of
    // the committed padding on the native path too (the placement box matches
    // it at rest).
    expect(style).toMatchObject({ paddingLeft: 8, paddingRight: 0, paddingTop: 24 })
    // The single Yoga-managed child is a plain fill container: the wrapper owns
    // the padding, so the placement box is the padded content box.
    expect(contentContainerStyle(getByText('content'))).toMatchObject({ flex: 1 })
    expect(contentContainerStyle(getByText('content'))).not.toHaveProperty('paddingTop')
  })

  test('passes the committed Yoga padding in pixels to the native view', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // dp → raw px, rounded, edges-filtered: the native side stores these as the
    // committed Yoga padding and re-places the content in that exact box.
    expect(getByLabelText('inset-sync-native:false:top|left|right:padding:63,21,0')).toBeTruthy()
  })

  test('passes a custom edge selection to the native view and filters the padding', async () => {
    mockInsets = withInsets({ left: 8, right: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const style = StyleSheet.flatten(
      getByLabelText('inset-sync-native:false:left|right:padding:0,21,21').props.style,
    )
    expect(style).toMatchObject({ paddingLeft: 8, paddingRight: 8, paddingTop: 0 })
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

  test('paints an explicit background color when the page uses a palette', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView backgroundColor='#123456'>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(StyleSheet.flatten(getByLabelText(DEFAULT_NATIVE_LABEL).props.style)).toMatchObject({
      backgroundColor: '#123456',
    })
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

  test('keeps the hook bottom edge in the cache record instead of zeroing it', async () => {
    mockInsets = withInsets({ bottom: 48, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    // The event carries only the top/lateral bridge edges; the bottom belongs
    // to the safe-area delivery. Recording a synthesized zero would poison the
    // per-orientation slot and shift every consumer that reads it.
    await emitInsets({ left: 0, right: 0, top: 63 })

    expect(mockRecordInsets).toHaveBeenCalledWith(
      { bottom: 48, left: 0, right: 0, top: 63 / PIXEL_RATIO },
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
    // so the wrapper pads with it as soon as it lands — top and laterals alike.
    const style = StyleSheet.flatten(
      getByLabelText('inset-sync-native:false:top|left|right:padding:63,21,11').props.style,
    )
    expect(style).toMatchObject({ paddingLeft: 8, paddingRight: 4, paddingTop: 24 })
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

    expect(
      StyleSheet.flatten(
        getByLabelText('inset-sync-native:false:top|left|right:padding:108,0,0').props.style,
      ),
    ).toMatchObject({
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

    // top 30 dp → 79 px, laterals 8/4 dp → 21/11 px.
    expect(
      StyleSheet.flatten(
        getByLabelText('inset-sync-native:false:top|left|right:padding:79,21,11').props.style,
      ),
    ).toMatchObject({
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
