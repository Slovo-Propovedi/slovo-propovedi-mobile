import { screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { CoverDimensions } from './CoverDimensions'

describe('<CoverDimensions>', () => {
  test('renders the original dimensions read-only', async () => {
    await renderWithProviders(<CoverDimensions cover={{ imageHeight: 768, imageWidth: 1024 }} />)

    expect(screen.getByText('1024 × 768')).toBeTruthy()
  })

  test('hides the line while a dimension is unknown', async () => {
    await renderWithProviders(<CoverDimensions cover={{ imageHeight: 768, imageWidth: null }} />)

    expect(screen.queryByText(/×/)).toBeNull()
  })
})
