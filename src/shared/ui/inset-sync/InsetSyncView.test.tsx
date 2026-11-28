import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { Text, View } from 'react-native'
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

const emitInsets = async (insets: PaddingInsets) => {
  await act(async () => {
    mockInsetsHandler?.({
      nativeEvent: { ...insets, frameHeight: 2400, frameWidth: 1080 },
    })
  })
}

describe('<InsetSyncView>', () => {
  beforeEach(() => {
    mockInsetsHandler = undefined
    mockRenderCount = 0
    mockRecordInsets.mockClear()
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

  test('feeds the emitted insets back to the native view as paddingInsets', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:top|left|right:0,0,0')).toBeTruthy()

    await emitInsets({ left: 8, right: 4, top: 24 })

    expect(getByLabelText('inset-sync-native:false:top|left|right:24,8,4')).toBeTruthy()
  })

  test('feeds the emitted insets into the insets cache as a trusted native source', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await emitInsets({ left: 8, right: 4, top: 24 })

    expect(mockRecordInsets).toHaveBeenCalledWith(
      { bottom: 0, left: 8, right: 4, top: 24 },
      1080,
      2400,
      'native-event',
    )
  })

  test('ignores a repeated identical insets event instead of re-rendering', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    await emitInsets({ left: 0, right: 0, top: 24 })
    const rendersAfterFirstEvent = mockRenderCount

    await emitInsets({ left: 0, right: 0, top: 24 })

    expect(mockRenderCount).toBe(rendersAfterFirstEvent)
    expect(getByLabelText('inset-sync-native:false:top|left|right:24,0,0')).toBeTruthy()
  })
})
