import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { INDENTS } from '../theme/themed'
import { AdminShellSkeleton } from './admin-shell-skeleton'

const ROW_COUNT = 6

jest.mock('../inset-sync/InsetSyncView', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

// The shell root is the only padded ancestor of the rows; the safe-area top
// is applied natively by the wrapper, not as JS padding.
const rootPaddingTop = (): number => {
  const [row] =
    screen.root?.queryAll(instance => instance.props.testID === 'admin-skeleton-row') ?? []
  let padding = 0
  let current: null | TestInstance = row ?? null

  while (current !== null) {
    padding += StyleSheet.flatten(current.props.style)?.paddingTop ?? 0
    current = current.parent
  }

  return padding
}

describe('<AdminShellSkeleton>', () => {
  test('renders placeholder rows for the admin shell', async () => {
    const { findAllByTestId } = await renderWithProviders(<AdminShellSkeleton />)

    expect((await findAllByTestId('admin-skeleton-row')).length).toBe(ROW_COUNT)
  })

  test('applies the top and lateral insets natively beside the shell padding', async () => {
    const { getByText } = await renderWithProviders(<AdminShellSkeleton />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
    expect(rootPaddingTop()).toBe(INDENTS.medium)
  })
})
