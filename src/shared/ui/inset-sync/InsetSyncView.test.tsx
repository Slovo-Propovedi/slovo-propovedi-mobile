import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { DeviceEventEmitter, PixelRatio, StyleSheet, Text, View } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { type EdgeInsets } from '../layout/lib/insetsCachePersistence'
import { INSET_SYNC_EVENT_NAME, INSET_SYNC_FRAME_EVENT_NAME } from './events'
import { type InsetSyncViewProps } from './InsetSyncView'
import {
  type NativeFramePayload,
  type NativeInsetsPayload,
  type NativeInsetSyncViewProps,
  type PaddingInsets,
} from './types'

let mockInsets: EdgeInsets = { bottom: 0, left: 0, right: 0, top: 0 }
let mockFrameInsets: EdgeInsets | null = null
let mockRenderCount = 0

jest.mock('../layout/lib/useOrientationInsets', () => ({
  useOrientationInsets: () => mockInsets,
}))

jest.mock('../layout/lib/useFrameInsets', () => ({
  useFrameInsets: () => mockFrameInsets,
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

// The early frame-only handler writes through the frame store, not the insets
// store: the payload carries no insets.
const mockRecordFrameOnly = jest.fn()

jest.mock('../layout/lib/insetsCacheFrame', () => ({
  recordFrameOnly: (...args: unknown[]) => mockRecordFrameOnly(...args),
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

const emitEarlyFrame = async (payload: NativeFramePayload) => {
  await act(async () => {
    DeviceEventEmitter.emit(INSET_SYNC_FRAME_EVENT_NAME, payload)
  })
}

const contentContainerStyle = (content: TestInstance) =>
  StyleSheet.flatten(content.parent?.props.style)

describe('<InsetSyncView>', () => {
  beforeEach(() => {
    mockInsets = withInsets({})
    mockFrameInsets = null
    mockRenderCount = 0
    mockRecordInsets.mockClear()
    mockRecordFrameOnly.mockClear()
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

  test('takes the padding from the trusted frame pair when present', async () => {
    // The frame event writes the frame and the slot of its own orientation in
    // one notification; the wrapper reads that pair, so its padding cannot land
    // in a commit separate from the frame consumers' geometry.
    mockFrameInsets = withInsets({ left: 8, right: 4, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // top 24 dp → 63 px, laterals 8/4 dp → 21/11 px.
    const style = StyleSheet.flatten(
      getByLabelText('inset-sync-native:false:top|left|right:padding:63,21,11').props.style,
    )
    expect(style).toMatchObject({ paddingLeft: 8, paddingRight: 4, paddingTop: 24 })
  })

  test('prefers the trusted frame insets over the stale window-dimension hook', async () => {
    // A slow device flips useWindowDimensions long after the native event, so
    // the hook still carries the previous orientation's values.
    mockInsets = withInsets({ left: 35.8, right: 49.5, top: 35.8 })
    mockFrameInsets = withInsets({ left: 0, right: 0, top: 41.142857142857146 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(
      StyleSheet.flatten(
        getByLabelText('inset-sync-native:false:top|left|right:padding:108,0,0').props.style,
      ),
    ).toMatchObject({
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 41.142857142857146,
    })
  })

  test('falls back to the orientation hook without a trusted frame', async () => {
    mockInsets = withInsets({ left: 12, right: 4, top: 20 })
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.parent?.props.style)
    expect(wrapperStyle).toMatchObject({ paddingLeft: 12, paddingRight: 4, paddingTop: 20 })
  })

  test('follows the frame pair when the event lands', async () => {
    mockInsets = withInsets({})
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, rerender } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // The store update from the native delivery flips the wrapper padding and
    // every frame consumer in the same commit.
    mockFrameInsets = withInsets({ left: 8, right: 4, top: 24 })
    await rerender(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // top 24 dp → 63 px, laterals 8/4 dp → 21/11 px.
    expect(
      StyleSheet.flatten(
        getByLabelText('inset-sync-native:false:top|left|right:padding:63,21,11').props.style,
      ),
    ).toMatchObject({
      paddingTop: 24,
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

  test('records the early frame-only event in dp without touching the insets', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitEarlyFrame({ frameHeight: 2400, frameWidth: 1080, orientation: 'portrait' })

    // The frame is recorded alone (px → dp); the payload carries no insets, so
    // the insets store is never written by the early event.
    expect(mockRecordFrameOnly).toHaveBeenCalledWith(1080 / PIXEL_RATIO, 2400 / PIXEL_RATIO)
    expect(mockRecordInsets).not.toHaveBeenCalled()
  })

  test('drops an early frame whose orientation contradicts its dimensions', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    // The dimensions describe landscape while the payload claims portrait: such
    // a frame would read the wrong cache slot, so it never reaches the store.
    await emitEarlyFrame({ frameHeight: 1080, frameWidth: 2400, orientation: 'portrait' })

    expect(mockRecordFrameOnly).not.toHaveBeenCalled()
  })
})
