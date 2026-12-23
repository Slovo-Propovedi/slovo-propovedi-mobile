import { fireEvent } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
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

  test('focused suggestion row draws the result-row ring, inset by its gutter', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const ctx = getSharedTestCtx()
    isKeyboardFocusAtom(ctx, true)
    const gate = { highlighted: true, tabIndex: 0 as const }

    try {
      const { getByRole, getByTestId } = await renderWithProviders(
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
      const ringFrame = StyleSheet.flatten(
        (suggestionRing.parent as { props: { style?: StyleProp<ViewStyle> } }).props.style,
      )
      expect(ringFrame).toMatchObject({
        bottom: 0,
        left: INDENTS.high,
        right: INDENTS.high,
        top: 0,
      })
      expect(suggestionRingStyle).toMatchObject({
        borderRadius: RADIUSES.low,
        borderWidth: 2,
      })

      await fireEvent(suggestionButton, 'blur')
      await fireEvent(getByRole('button', { name: RESULT_TITLE }), 'focus')
      const resultRingStyle = StyleSheet.flatten(getByTestId(FOCUS_RING_TEST_ID).props.style)

      expect(suggestionRingStyle).toEqual(resultRingStyle)
    } finally {
      restorePlatform.restore()
    }
  })
})
