import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { ThemeDialog } from './ThemeDialog'

const TITLE = 'Тема оформления'
const CLOSE_LABEL = 'Закрыть'

describe('<ThemeDialog>', () => {
  test('renders the title and options', async () => {
    await renderWithProviders(<ThemeDialog visible onDismiss={jest.fn()} />)

    expect(screen.getByText(TITLE)).toBeTruthy()
  })

  test('renders a close X that calls onDismiss', async () => {
    const onDismiss = jest.fn()
    await renderWithProviders(<ThemeDialog visible onDismiss={onDismiss} />)

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  test('keeps a readable minimum width instead of shrinking to its content', async () => {
    await renderWithProviders(<ThemeDialog visible onDismiss={jest.fn()} />)

    const container = StyleSheet.flatten(screen.getByText(TITLE).parent?.parent?.props.style)

    expect(container.minWidth).toBe(MODAL_MIN_WIDTH)
    expect(container.width).toBeUndefined()
  })
})
