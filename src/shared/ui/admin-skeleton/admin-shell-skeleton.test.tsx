import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { resetInsetsCacheForTests } from '../layout'
import { INDENTS } from '../theme/themed'
import { AdminShellSkeleton } from './admin-shell-skeleton'

const ROW_COUNT = 6
const TOP_INSET = 24
const LEFT_INSET = 8

let mockTopInset = TOP_INSET
let mockLeftInset = LEFT_INSET

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({
      bottom: 0,
      left: mockLeftInset,
      right: 0,
      top: mockTopInset,
    }),
  }
})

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

// The shell root is padded with the `padding` shorthand, so the walk starts
// above the row (its own padding is internal) and sums both the specific edge
// and the shorthand fallback.
const rootPadding = (edge: 'paddingLeft' | 'paddingTop'): number => {
  const [row] =
    screen.root?.queryAll(instance => instance.props.testID === 'admin-skeleton-row') ?? []
  let padding = 0
  let current: null | TestInstance = row?.parent ?? null

  while (current !== null) {
    const style = StyleSheet.flatten(current.props.style)
    padding += style?.[edge] ?? style?.padding ?? 0
    current = current.parent
  }

  return padding
}

describe('<AdminShellSkeleton>', () => {
  beforeEach(() => {
    mockTopInset = TOP_INSET
    mockLeftInset = LEFT_INSET
    resetInsetsCacheForTests()
  })

  test('renders placeholder rows for the admin shell', async () => {
    const { findAllByTestId } = await renderWithProviders(<AdminShellSkeleton />)

    expect((await findAllByTestId('admin-skeleton-row')).length).toBe(ROW_COUNT)
  })

  test('keeps the shell padding and leaves the safe-area padding to the wrapper', async () => {
    const { getByText } = await renderWithProviders(<AdminShellSkeleton />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
    expect(rootPadding('paddingTop')).toBe(INDENTS.medium)
    expect(rootPadding('paddingLeft')).toBe(INDENTS.medium)
  })
})
