import { render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { Text, View } from 'react-native'
import { type InsetSyncViewProps } from './InsetSyncView'

const mockNativeView: ComponentType<InsetSyncViewProps> = ({ children, debugLogging, edges }) => (
  <View accessibilityLabel={`inset-sync-native:${String(debugLogging)}:${(edges ?? []).join('|')}`}>
    {children}
  </View>
)

let mockAcquiredView: ComponentType<InsetSyncViewProps> | null = mockNativeView

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => mockAcquiredView,
}))

let mockFallbackInsets = { bottom: 0, left: 0, right: 0, top: 0 }

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockFallbackInsets,
}))

// The native view is resolved once at module load, so each case needs a fresh module.
const loadInsetSyncView = (acquiredView: ComponentType<InsetSyncViewProps> | null) => {
  mockAcquiredView = acquiredView

  let InsetSyncView: ComponentType<InsetSyncViewProps> | undefined
  jest.isolateModules(() => {
    InsetSyncView = jest.requireActual<{ InsetSyncView: ComponentType<InsetSyncViewProps> }>(
      './InsetSyncView',
    ).InsetSyncView
  })

  if (!InsetSyncView) throw new Error('failed to load InsetSyncView')
  return InsetSyncView
}

describe('<InsetSyncView>', () => {
  test('renders the native view and passes debugLogging through', async () => {
    const InsetSyncView = loadInsetSyncView(mockNativeView)

    const { getByLabelText, getByText } = await render(
      <InsetSyncView debugLogging>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:true:top|left|right')).toBeTruthy()
    expect(getByText('content')).toBeTruthy()
  })

  test('applies top, left and right by default', async () => {
    const InsetSyncView = loadInsetSyncView(mockNativeView)

    const { getByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:top|left|right')).toBeTruthy()
  })

  test('passes a custom edge selection to the native view', async () => {
    const InsetSyncView = loadInsetSyncView(mockNativeView)

    const { getByLabelText } = await render(
      <InsetSyncView edges={['left', 'right']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByLabelText('inset-sync-native:false:left|right')).toBeTruthy()
  })

  test('falls back to a plain View when the native module is missing', async () => {
    const InsetSyncView = loadInsetSyncView(null)

    const { getByText, queryByLabelText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(queryByLabelText(/inset-sync-native/)).toBeNull()
    expect(getByText('content')).toBeTruthy()
  })

  test('pads the fallback view from the live insets for the selected edges', async () => {
    mockFallbackInsets = { bottom: 0, left: 8, right: 4, top: 24 }
    const InsetSyncView = loadInsetSyncView(null)

    const { getByText } = await render(
      <InsetSyncView edges={['left']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(getByText('content').parent).toHaveStyle({
      paddingLeft: 8,
      paddingRight: 0,
      paddingTop: 0,
    })
  })
})
