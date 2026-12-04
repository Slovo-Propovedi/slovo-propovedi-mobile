import { screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { CoverEditSkeleton } from './CoverEditSkeleton'

describe('<CoverEditSkeleton>', () => {
  test('mirrors the editor structure section by section', async () => {
    await renderWithProviders(<CoverEditSkeleton />)

    expect(screen.getByTestId('cover-edit-skeleton-preview')).toBeTruthy()
    expect(screen.getByTestId('cover-edit-skeleton-label')).toBeTruthy()
    expect(screen.getByTestId('cover-edit-skeleton-colors')).toBeTruthy()
    expect(screen.getAllByTestId('cover-edit-skeleton-color-row')).toHaveLength(2)
    expect(screen.getByTestId('cover-edit-skeleton-blurhash')).toBeTruthy()
  })
})
