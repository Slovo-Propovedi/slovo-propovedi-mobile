import { screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { AdminShellSkeleton } from './admin-shell-skeleton'

const ROW_COUNT = 6

describe('<AdminShellSkeleton>', () => {
  test('renders placeholder rows for the admin shell', async () => {
    const { findAllByTestId } = await renderWithProviders(<AdminShellSkeleton />)

    expect((await findAllByTestId('admin-skeleton-row')).length).toBe(ROW_COUNT)
  })

  test('applies the top safe-area edge natively like the admin roots', async () => {
    await renderWithProviders(<AdminShellSkeleton />)

    const [safeAreaView] =
      screen.root?.queryAll(
        instance =>
          typeof instance.props.edges === 'object' &&
          instance.props.edges !== null &&
          !Array.isArray(instance.props.edges),
      ) ?? []

    expect(safeAreaView?.props.edges).toEqual({
      bottom: 'off',
      left: 'off',
      right: 'off',
      top: 'additive',
    })
  })
})
