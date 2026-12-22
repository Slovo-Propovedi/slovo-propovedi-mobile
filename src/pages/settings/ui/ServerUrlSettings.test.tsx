import { createCtx } from '@reatom/framework'
import { act, fireEvent, userEvent, waitFor, within } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { renderWithProviders } from 'shared/mocks'
import { serverUrlAtom } from 'shared/model'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { ServerUrlSettings } from './ServerUrlSettings'

const TEST_URL = 'https://test.example.com'
const DRAFT_URL = 'https://draft.example.com'
const INVALID_URL = 'http://insecure.example.com'
const ROW_BUTTON_NAME = /URL сервера API/
const SAVE_BUTTON_NAME = /Сохран/
const SAVED_LABEL = 'Сохранено!'
const SAVE_LABEL = 'Сохранить'
const VALIDATION_ERROR = 'Адрес сервера должен начинаться с https://'
const INPUT_PLACEHOLDER = 'https://api.example.com'

jest.mock('shared/api/axiosInstance', () => ({
  axiosInstance: { defaults: { baseURL: TEST_URL } },
}))

const renderWithCtx = async ({ keyboardFocus = false }: { keyboardFocus?: boolean } = {}) => {
  const ctx = createCtx()
  serverUrlAtom(ctx, TEST_URL)
  isKeyboardFocusAtom(ctx, keyboardFocus)
  return renderWithProviders(<ServerUrlSettings />, { ctx })
}

describe('<ServerUrlSettings>', () => {
  test('is collapsed by default and expands on row press', async () => {
    const user = userEvent.setup()
    const { getByRole, queryByPlaceholderText } = await renderWithCtx()
    const row = getByRole('button', { name: ROW_BUTTON_NAME })

    expect(row).toBeCollapsed()
    expect(queryByPlaceholderText(INPUT_PLACEHOLDER)).toBeNull()

    await user.press(row)

    expect(row).toBeExpanded()
    expect(queryByPlaceholderText(INPUT_PLACEHOLDER)).toBeTruthy()
  })

  test('renders server URL input with seeded value after expand', async () => {
    const user = userEvent.setup()
    const { getByPlaceholderText, getByRole } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))

    expect(getByPlaceholderText(INPUT_PLACEHOLDER)).toBeTruthy()
  })

  test('renders save button after expand', async () => {
    const user = userEvent.setup()
    const { getByRole } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))

    expect(getByRole('button', { name: SAVE_BUTTON_NAME })).toBeTruthy()
  })

  test('pressing save does not crash', async () => {
    const user = userEvent.setup()
    const { getByRole } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))
    await user.press(getByRole('button', { name: SAVE_BUTTON_NAME }))

    expect(getByRole('button', { name: SAVE_BUTTON_NAME })).toBeTruthy()
  })

  test('keeps save disabled and inactive while the URL is unchanged', async () => {
    const user = userEvent.setup()
    const { getByRole, queryByText } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))
    const save = getByRole('button', { name: SAVE_BUTTON_NAME })

    expect(save).toBeDisabled()
    await user.press(save)
    expect(queryByText(SAVED_LABEL)).toBeNull()
    expect(getByRole('button', { name: SAVE_BUTTON_NAME })).toBeDisabled()
  })

  test('enables save after a valid edit and saves the new URL', async () => {
    const user = userEvent.setup()
    const { getByPlaceholderText, getByRole, getByText } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))
    const input = getByPlaceholderText(INPUT_PLACEHOLDER)
    await user.clear(input)
    await user.type(input, DRAFT_URL)

    const save = getByRole('button', { name: SAVE_LABEL })
    expect(save).toBeEnabled()
    await user.press(save)

    await waitFor(() => expect(getByText(SAVED_LABEL)).toBeTruthy())
  })

  test('keeps save enabled for an invalid edit and shows the error on press', async () => {
    const user = userEvent.setup()
    const { getByPlaceholderText, getByRole, getByText } = await renderWithCtx()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))
    const input = getByPlaceholderText(INPUT_PLACEHOLDER)
    await user.clear(input)
    await user.type(input, INVALID_URL)

    const save = getByRole('button', { name: SAVE_LABEL })
    expect(save).toBeEnabled()
    await user.press(save)

    expect(getByText(VALIDATION_ERROR)).toBeTruthy()
  })

  test('suppresses the browser outline on the URL input while keeping the field focus ring', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const user = userEvent.setup()
      const { getByPlaceholderText, getByRole, getByTestId, queryByTestId } = await renderWithCtx({
        keyboardFocus: true,
      })
      const row = getByRole('button', { name: ROW_BUTTON_NAME })

      await user.press(row)
      await act(async () => {
        fireEvent(row, 'blur')
      })
      const input = getByPlaceholderText(INPUT_PLACEHOLDER)

      expect(StyleSheet.flatten(input.props.style)).toMatchObject({ outlineStyle: 'none' })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()

      await act(async () => {
        fireEvent(input, 'focus')
      })

      const ring = getByTestId(FOCUS_RING_TEST_ID)
      const fieldHost = ring.parent
      if (fieldHost === null) throw new Error('focus ring has no host container')

      expect(within(fieldHost).getByPlaceholderText(INPUT_PLACEHOLDER)).toBeTruthy()

      await act(async () => {
        fireEvent(input, 'blur')
      })

      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('re-seeds the form from the saved URL after collapse and reopen', async () => {
    const user = userEvent.setup()
    const { getByPlaceholderText, getByRole } = await renderWithCtx()
    const row = getByRole('button', { name: ROW_BUTTON_NAME })

    await user.press(row)
    const input = getByPlaceholderText(INPUT_PLACEHOLDER)
    await user.clear(input)
    await user.type(input, DRAFT_URL)

    // Collapse unmounts the body (conditional render), so reopening starts from
    // the saved atom value rather than restoring the unsaved draft.
    await user.press(row)
    await user.press(row)

    expect(getByPlaceholderText(INPUT_PLACEHOLDER)).toHaveDisplayValue(TEST_URL)
  })
})
