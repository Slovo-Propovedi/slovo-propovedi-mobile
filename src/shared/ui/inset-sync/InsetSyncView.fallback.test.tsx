import { render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { Text } from 'react-native'
import { type InsetSyncViewProps } from './InsetSyncView'

let mockFallbackInsets = { bottom: 0, left: 0, right: 0, top: 0 }

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => null,
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockFallbackInsets,
}))

// The native view is resolved once at module load, so the module is required
// inside the tests, after the mocks above are in place.
const loadInsetSyncView = () =>
  jest.requireActual<{ InsetSyncView: ComponentType<InsetSyncViewProps> }>('./InsetSyncView')
    .InsetSyncView

describe('<InsetSyncView> fallback', () => {
  beforeEach(() => {
    mockFallbackInsets = { bottom: 0, left: 0, right: 0, top: 0 }
  })

  test('renders a plain View when the native module is missing', async () => {
    const InsetSyncView = loadInsetSyncView()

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
    const InsetSyncView = loadInsetSyncView()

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
