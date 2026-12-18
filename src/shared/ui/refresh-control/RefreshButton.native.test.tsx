import { act, fireEvent, screen, userEvent } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { renderWithProviders } from '../../mocks/renderWithProviders'

let mockIsTvPlatform = false
let mockPageDownTarget: number | undefined

jest.mock('../../lib/tv/isTVPlatform', () => ({
  isTVPlatform: () => mockIsTvPlatform,
}))

jest.mock('../../lib/list-navigation/focusTargetQueries', () => ({
  usePageDownFocusTarget: () => mockPageDownTarget,
}))

interface RefreshButtonTestProps {
  onRefresh?: () => Promise<void> | void
  refreshing?: boolean
}

// jest-expo resolves `.native.tsx` first; keep the native implementation explicit.
const { RefreshButton } = jest.requireActual<{
  RefreshButton: ComponentType<RefreshButtonTestProps>
}>('./RefreshButton.native.tsx')

const LABEL = 'Обновить'

describe('<RefreshButton> (native)', () => {
  beforeEach(() => {
    mockIsTvPlatform = false
    mockPageDownTarget = undefined
  })

  test('renders nothing outside TV even with reload props', async () => {
    await renderWithProviders(<RefreshButton refreshing={false} onRefresh={jest.fn()} />)

    expect(screen.queryByRole('button', { name: LABEL })).toBeNull()
  })

  test('renders the refresh button on Android TV and triggers the screen reload', async () => {
    mockIsTvPlatform = true
    const onRefresh = jest.fn()
    await renderWithProviders(<RefreshButton refreshing={false} onRefresh={onRefresh} />)

    await userEvent.setup().press(screen.getByRole('button', { name: LABEL }))

    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  test('leaves the header untouched on TV when no reload handler is passed', async () => {
    mockIsTvPlatform = true
    await renderWithProviders(<RefreshButton />)

    expect(screen.queryByRole('button', { name: LABEL })).toBeNull()
  })

  test('routes D-pad Down from the button to the page list target', async () => {
    mockIsTvPlatform = true
    mockPageDownTarget = 92
    await renderWithProviders(<RefreshButton refreshing={false} onRefresh={jest.fn()} />)

    expect(screen.getByRole('button', { name: LABEL }).props.nextFocusDown).toBe(92)
  })

  test('shows a spinner instead of the button while refreshing', async () => {
    mockIsTvPlatform = true
    await renderWithProviders(<RefreshButton refreshing onRefresh={jest.fn()} />)

    expect(screen.queryByRole('button', { name: LABEL })).toBeNull()
    expect(screen.toJSON()).not.toBeNull()
  })

  test('re-claims focus when the button returns after the refresh spinner', async () => {
    mockIsTvPlatform = true
    const onRefresh = jest.fn()
    const { rerender } = await renderWithProviders(
      <RefreshButton refreshing={false} onRefresh={onRefresh} />,
    )
    await fireEvent(screen.getByRole('button', { name: LABEL }), 'focus')

    await act(async () => {
      rerender(<RefreshButton refreshing onRefresh={onRefresh} />)
    })
    expect(screen.queryByRole('button', { name: LABEL })).toBeNull()

    await act(async () => {
      rerender(<RefreshButton refreshing={false} onRefresh={onRefresh} />)
    })
    const button = screen.getByRole('button', { name: LABEL })
    expect(button.props.hasTVPreferredFocus).toBe(true)

    await fireEvent(button, 'focus')
    expect(screen.getByRole('button', { name: LABEL }).props.hasTVPreferredFocus).toBe(false)
  })

  test('does not steal focus when the button was not focused before the spinner', async () => {
    mockIsTvPlatform = true
    const onRefresh = jest.fn()
    const { rerender } = await renderWithProviders(
      <RefreshButton refreshing={false} onRefresh={onRefresh} />,
    )

    await act(async () => {
      rerender(<RefreshButton refreshing onRefresh={onRefresh} />)
    })
    await act(async () => {
      rerender(<RefreshButton refreshing={false} onRefresh={onRefresh} />)
    })

    expect(screen.getByRole('button', { name: LABEL }).props.hasTVPreferredFocus).toBe(false)
  })
})
