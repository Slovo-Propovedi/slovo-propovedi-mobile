import { fireEvent } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { preachersMocks } from 'shared/api/generated'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID, LIST_ROW_TINT_TEST_ID } from 'shared/ui'
import { INDENTS, RADIUSES } from 'shared/ui/theme'
import { SearchListItem } from './SearchListItem'
import { SearchSuggestionListRow } from './SearchSuggestionListRow'

const HINT_AVATAR = 'https://example.com/ivan.png'
const HINT = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: HINT_AVATAR,
  name: 'Иван Златоуст',
})
const SUGGESTION = {
  avatar: HINT.avatar,
  category: 'preacher' as const,
  id: HINT.id,
  value: HINT.name,
}
const SUGGESTION_NAME = /Иван Златоуст/
const RESULT_TITLE = 'Плейлист веры'

const countImageSources = (
  container: Awaited<ReturnType<typeof renderWithProviders>>['container'],
  uri: string,
) => container.queryAll(node => node.props?.source?.uri === uri).length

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
  test('shows the preacher hint avatar', async () => {
    const { container } = await renderSuggestion()

    expect(countImageSources(container, HINT_AVATAR)).toBe(1)
  })

  test('shows the brand placeholder when the hint has no avatar', async () => {
    const hint = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: 'Пётр',
    })

    const { container } = await renderWithProviders(
      <SearchSuggestionListRow
        onPress={jest.fn()}
        suggestion={{
          avatar: hint.avatar,
          category: 'preacher',
          id: hint.id,
          value: hint.name,
        }}
      />,
    )

    expect(countImageSources(container, APP_ICON_URI)).toBe(1)
  })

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

  test('focused suggestion row draws the result-row ring, inset by its gutter', async () => {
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
      const resultRing = getByTestId(FOCUS_RING_TEST_ID)
      const resultRingStyle = StyleSheet.flatten(resultRing.props.style)
      const resultRingFrame = StyleSheet.flatten(
        (resultRing.parent as { props: { style?: StyleProp<ViewStyle> } }).props.style,
      )

      expect(resultRingFrame).toMatchObject({
        bottom: 0,
        left: INDENTS.high,
        right: INDENTS.high,
        top: 0,
      })
      expect(suggestionRingStyle).toEqual(resultRingStyle)
      for (const tint of getAllByTestId(LIST_ROW_TINT_TEST_ID))
        expect(StyleSheet.flatten(tint.props.style)).toMatchObject({
          left: INDENTS.high,
          right: INDENTS.high,
        })
    } finally {
      restorePlatform.restore()
    }
  })
})
