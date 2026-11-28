import { render } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { StyleSheet, Text } from 'react-native'
import { type InsetSyncViewProps } from './InsetSyncView'

jest.mock('./acquireInsetSyncNativeView', () => ({
  acquireInsetSyncNativeView: () => null,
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

describe('<InsetSyncView> fallback', () => {
  beforeEach(() => {
    mockRecordInsets.mockClear()
  })

  test('renders a layout passthrough when the native module is missing', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByText, queryByLabelText } = await render(
      <InsetSyncView edges={['left']}>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(queryByLabelText(/inset-sync-native/)).toBeNull()
    expect(getByText('content')).toBeTruthy()
  })

  test('adds no padding of its own: the JS root padding positions the content', async () => {
    const InsetSyncView = loadInsetSyncView()

    const { getByText } = await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    const wrapperStyle = StyleSheet.flatten(getByText('content').parent?.props.style)
    expect(wrapperStyle?.paddingLeft).toBeUndefined()
    expect(wrapperStyle?.paddingRight).toBeUndefined()
    expect(wrapperStyle?.paddingTop).toBeUndefined()
  })

  test('never records insets without the native view', async () => {
    const InsetSyncView = loadInsetSyncView()

    await render(
      <InsetSyncView>
        <Text>content</Text>
      </InsetSyncView>,
    )

    expect(mockRecordInsets).not.toHaveBeenCalled()
  })
})
