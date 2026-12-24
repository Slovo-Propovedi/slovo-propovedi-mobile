import { fireEvent } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID, LIST_ROW_TINT_TEST_ID } from 'shared/ui'
import { INDENTS, RADIUSES } from 'shared/ui/theme'
import { SearchListItem } from './SearchListItem'
import { SearchSuggestionListRow } from './SearchSuggestionListRow'

const SUGGESTION = { category: 'artist' as const, value: 'Иван Златоуст' }
const SUGGESTION_NAME = /Иван Златоуст/
const RESULT_TITLE = 'Плейлист веры'

const renderSuggestion = (
  rowGutter?: number,
  listFocus?: Parameters<typeof SearchSuggestionListRow>[0]['listFocus'],
) =>
  renderWithProviders(
    <SearchSuggestionListRow
      onPress={jest.fn()}
      rowGutter={rowGutter}
      listFocus={listFocus}
      suggestion={SUGGESTION}
    />,
  )

describe('<SearchSuggestionListRow>', () => {
  test('keeps the compact content inset while the row stays full-bleed', async () => {
    const { getByRole } = await renderSuggestion()
    const style = StyleSheet.flatten(getByRole('button', { name: SUGGESTION_NAME }).props.style)

    expect(style).toMatchObject({ paddingHorizontal: INDENTS.high })
    expect(style.marginHorizontal).toBeUndefined()
    expect(style.width).toBeUndefined()
  })

  test('folds the wider row gutter into the full-bleed content inset', async () => {
    const { getByRole } = await renderSuggestion(INDENTS.high)
    const style = StyleSheet.flatten(getByRole('button', { name: SUGGESTION_NAME }).props.style)

    expect(style).toMatchObject({ paddingHorizontal: INDENTS.high + INDENTS.middle })
    expect(style.marginHorizontal).toBeUndefined()
  })

  test('renders the same full-bleed row shell as a result row', async () => {
    const { getByRole } = await renderWithProviders(
      <>
        <SearchSuggestionListRow
          onPress={jest.fn()}
          suggestion={SUGGESTION}
          rowGutter={INDENTS.high}
        />
        <SearchListItem onPress={jest.fn()} title={RESULT_TITLE} rowGutter={INDENTS.high} />
      </>,
    )
    const suggestionStyle = StyleSheet.flatten(
      getByRole('button', { name: SUGGESTION_NAME }).props.style,
    )
    const resultStyle = StyleSheet.flatten(getByRole('button', { name: RESULT_TITLE }).props.style)

    expect(suggestionStyle.paddingHorizontal).toBe(resultStyle.paddingHorizontal)
    expect(suggestionStyle.marginHorizontal).toBeUndefined()
    expect(resultStyle.marginHorizontal).toBeUndefined()
  })

  test('focused suggestion row draws the same full-bleed ring and highlight as a result row', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const ctx = getSharedTestCtx()
    isKeyboardFocusAtom(ctx, true)
    const gate = { highlighted: true, tabIndex: 0 as const }

    try {
      const { getAllByTestId, getByRole, getByTestId } = await renderWithProviders(
        <>
          <SearchSuggestionListRow
            listFocus={gate}
            onPress={jest.fn()}
            suggestion={SUGGESTION}
            rowGutter={INDENTS.high}
          />
          <SearchListItem
            listFocus={gate}
            onPress={jest.fn()}
            title={RESULT_TITLE}
            rowGutter={INDENTS.high}
          />
        </>,
        { ctx },
      )
      const suggestionButton = getByRole('button', { name: SUGGESTION_NAME })
      await fireEvent(suggestionButton, 'focus')
      const suggestionRing = getByTestId(FOCUS_RING_TEST_ID)
      const suggestionRingStyle = StyleSheet.flatten(suggestionRing.props.style)
      expect(suggestionRing.parent).toBe(suggestionButton)
      expect(suggestionRingStyle).toMatchObject({
        borderRadius: RADIUSES.low,
        borderWidth: 2,
        bottom: 0,
        left: 0,
        right: 0,
        top: 0,
      })

      await fireEvent(suggestionButton, 'blur')
      const resultButton = getByRole('button', { name: RESULT_TITLE })
      await fireEvent(resultButton, 'focus')
      const resultRing = getByTestId(FOCUS_RING_TEST_ID)
      const resultRingStyle = StyleSheet.flatten(resultRing.props.style)
      expect(resultRing.parent).toBe(resultButton)

      expect(suggestionRingStyle).toEqual(resultRingStyle)
      for (const tint of getAllByTestId(LIST_ROW_TINT_TEST_ID))
        expect(StyleSheet.flatten(tint.props.style)).toMatchObject({
          left: 0,
          right: 0,
        })
    } finally {
      restorePlatform.restore()
    }
  })
})
