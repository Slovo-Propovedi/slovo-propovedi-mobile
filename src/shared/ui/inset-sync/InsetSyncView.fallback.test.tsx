import { act, render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { DeviceEventEmitter, StyleSheet, Text } from 'react-native'
import { type EdgeInsets } from '../layout/lib/insetsCachePersistence'
import { INSET_SYNC_EVENT_NAME, INSET_SYNC_FRAME_EVENT_NAME } from './events'
import { type InsetSyncViewProps } from './InsetSyncView'

let mockInsets: EdgeInsets = { bottom: 0, left: 0, right: 0, top: 0 }

jest.mock('../layout/lib/useOrientationInsets', () => ({
  useOrientationInsets: () => mockInsets,
}))

jest.mock('../layout/lib/useFrameInsets', () => ({
  useFrameInsets: () => null,
}))

const WRAPPER_BACKGROUND = '#0f0f0f'

jest.mock('../theme/ThemeContext/useTheme', () => ({
  useTheme: () => ({ currentTheme: { background: WRAPPER_BACKGROUND } }),
}))

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => null,
}))

const mockRecordInsets = jest.fn()

jest.mock('../layout/lib/insetsCache', () => ({
  recordInsets: (...args: unknown[]) => mockRecordInsets(...args),
}))

const mockRecordFrameOnly = jest.fn()

jest.mock('../layout/lib/insetsCacheFrame', () => ({
  recordFrameOnly: (...args: unknown[]) => mockRecordFrameOnly(...args),
}))

// The native view is resolved once at module load, so the module is required
// inside the tests, after the mock above is in place.
const loadInsetSyncView = () =>
  jest.requireActual<{ InsetSyncView: ComponentType<InsetSyncViewProps> }>('./InsetSyncView')
    .InsetSyncView

describe('<InsetSyncView> fallback', () => {
  beforeEach(() => {
    mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
    mockRecordInsets.mockClear()
    mockRecordFrameOnly.mockClear()
  })

  test('renders a plain View when the native module is missing', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByText, queryByLabelText } = await render(
      <InsetSyncView edges={['left']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(queryByLabelText(/inset-sync-native/)).toBeNull()
    expect(getByText('content')).toBeTruthy()
  })

  test('owns the padding on every platform: the hook positions the content', async () => {
    mockInsets = { bottom: 0, left: 12, right: 4, top: 20 }
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.props.style)
    expect(wrapperStyle?.paddingLeft).toBe(12)
    expect(wrapperStyle?.paddingRight).toBe(4)
    expect(wrapperStyle?.paddingTop).toBe(20)
  })

  test('filters the padding by the enabled edges', async () => {
    mockInsets = { bottom: 0, left: 12, right: 4, top: 20 }
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.props.style)
    expect(wrapperStyle?.paddingLeft).toBe(12)
    expect(wrapperStyle?.paddingRight).toBe(4)
    expect(wrapperStyle?.paddingTop).toBe(0)
  })

  test('paints the theme background on the fallback wrapper', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.props.style)
    expect(wrapperStyle?.backgroundColor).toBe(WRAPPER_BACKGROUND)
  })

  test('paints an explicit background color on the fallback wrapper', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView backgroundColor='#123456'>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.props.style)
    expect(wrapperStyle?.backgroundColor).toBe('#123456')
  })

  test('never records insets without the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await act(async () => {
      DeviceEventEmitter.emit(INSET_SYNC_EVENT_NAME, {
        frameHeight: 2400,
        frameWidth: 1080,
        left: 0,
        right: 0,
        top: 10,
      })
    })

    expect(mockRecordInsets).not.toHaveBeenCalled()
  })

  test('never records an early frame without the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )
    await act(async () => {
      DeviceEventEmitter.emit(INSET_SYNC_FRAME_EVENT_NAME, {
        frameHeight: 2400,
        frameWidth: 1080,
        orientation: 'portrait',
      })
    })

    expect(mockRecordFrameOnly).not.toHaveBeenCalled()
  })
})
