import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { resetInsetsCacheForTests } from '../layout'
import { INDENTS } from '../theme/themed'
import { AdminShellSkeleton } from './admin-shell-skeleton'

const ROW_COUNT = 6
const TOP_INSET = 24

let mockTopInset = TOP_INSET

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: mockTopInset }),
  }
})

// The shell root is the only padded ancestor of the rows.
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
  beforeEach(() => {
    mockTopInset = TOP_INSET
    resetInsetsCacheForTests()
  })

  test('renders placeholder rows for the admin shell', async () => {
    const { findAllByTestId } = await renderWithProviders(<AdminShellSkeleton />)

    expect((await findAllByTestId('admin-skeleton-row')).length).toBe(ROW_COUNT)
  })

  test('applies the cached top inset beside the shell padding', async () => {
    await renderWithProviders(<AdminShellSkeleton />)

    expect(rootPaddingTop()).toBe(INDENTS.medium + TOP_INSET)
  })
})
