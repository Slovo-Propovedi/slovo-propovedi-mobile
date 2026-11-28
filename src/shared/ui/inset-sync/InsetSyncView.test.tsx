import { render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { Text, View } from 'react-native'
import { type InsetSyncViewProps } from './InsetSyncView'

const mockNativeView: ComponentType<InsetSyncViewProps> = ({ children, debugLogging }) => (
  <View accessibilityLabel={`inset-sync-native:${String(debugLogging)}`}>{children}</View>
)

let mockAcquiredView: ComponentType<InsetSyncViewProps> | null = mockNativeView

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => mockAcquiredView,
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

    expect(getByLabelText('inset-sync-native:true')).toBeTruthy()
    expect(getByText('content')).toBeTruthy()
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
})
