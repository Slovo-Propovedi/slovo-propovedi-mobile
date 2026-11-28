import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { PixelRatio, Text, View } from 'react-native'
import { type InsetSyncViewProps } from './InsetSyncView'
import { type NativeInsetSyncViewProps, type PaddingInsets } from './types'

let mockInsetsHandler: NativeInsetSyncViewProps['onInsetsChanged']
let mockRenderCount = 0

const paddingLabel = (paddingInsets?: PaddingInsets) =>
  paddingInsets ? `${paddingInsets.top},${paddingInsets.left},${paddingInsets.right}` : 'none'

const mockNativeView: ComponentType<NativeInsetSyncViewProps> = ({
  children,
  debugLogging,
  edges,
  onInsetsChanged,
  paddingInsets,
}) => {
  mockInsetsHandler = onInsetsChanged
  mockRenderCount += 1

  return (
    <View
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

    expect(getByLabelText('inset-sync-native:true:top|left|right:none')).toBeTruthy()
    expect(getByText('content')).toBeTruthy()
  })

  test('applies top, left and right by default', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:top|left|right:none')).toBeTruthy()
  })

  test('passes a custom edge selection to the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:left|right:none')).toBeTruthy()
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

  test('does not echo the event back to the native view as a prop', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    await emitInsets({ left: 8, right: 4, top: 24 })

    expect(getByLabelText('inset-sync-native:false:top|left|right:none')).toBeTruthy()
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
