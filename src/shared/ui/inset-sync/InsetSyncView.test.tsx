import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { PixelRatio, StyleSheet, Text, View } from 'react-native'
import { type EdgeInsets } from '../layout/lib/insetsCachePersistence'
import { type InsetSyncViewProps } from './InsetSyncView'
import { type NativeInsetSyncViewProps, type PaddingInsets } from './types'

let mockInsets: EdgeInsets = { bottom: 0, left: 0, right: 0, top: 0 }
let mockInsetsHandler: NativeInsetSyncViewProps['onInsetsChanged']
let mockRenderCount = 0

jest.mock('../layout/lib/useOrientationInsets', () => ({
  useOrientationInsets: () => mockInsets,
}))

const paddingLabel = (paddingInsets?: PaddingInsets) =>
  paddingInsets ? `${paddingInsets.top},${paddingInsets.left},${paddingInsets.right}` : 'none'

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

  test('renders the native view and passes debugLogging through', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView debugLogging>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:true:top|left|right:0,0,0')).toBeTruthy()
    expect(getByText('content')).toBeTruthy()
  })

  test('applies top, left and right by default', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:top|left|right:0,0,0')).toBeTruthy()
  })

  test('passes a custom edge selection to the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:left|right:0,0,0')).toBeTruthy()
  })

  test('owns the Yoga padding and passes its pixel reference to the native view', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    // The prop is the wrapper's Yoga padding in the native px domain: the
    // shifter compares it against the dispatched WindowInsets.
    expect(getByLabelText('inset-sync-native:false:top|left|right:63,21,0')).toBeTruthy()
    expect(StyleSheet.flatten(getByText('content').parent?.props.style)).toMatchObject({
      paddingLeft: 8,
      paddingRight: 0,
      paddingTop: 24,
    })
  })

  test('filters both the padding and its reference by the enabled edges', async () => {
    mockInsets = withInsets({ left: 8, right: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText, getByText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:left|right:0,21,21')).toBeTruthy()
    expect(StyleSheet.flatten(getByText('content').parent?.props.style)).toMatchObject({
      paddingLeft: 8,
      paddingRight: 8,
      paddingTop: 0,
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

  test('keeps the committed reference when an event arrives', async () => {
    mockInsets = withInsets({ left: 8, top: 24 })
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    await emitInsets({ left: 40, right: 0, top: 100 })

    // The event feeds the cache only: the reference stays the committed Yoga
    // padding, so the native shift is measured against the real style values.
    expect(getByLabelText('inset-sync-native:false:top|left|right:63,21,0')).toBeTruthy()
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
