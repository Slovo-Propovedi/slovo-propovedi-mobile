import { screen } from '@testing-library/react-native'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { renderWithProviders } from '../../mocks'
import { INDENTS } from '../theme/themed'
import { KeyHintCapsule } from './KeyHintCapsule'
import { SEARCH_SUGGESTION_AND_RESULT_HINTS } from './webHintPresets'

const LONG_WORDING = 'по подсказкам и результатам'
const ACTION_GAP = 8

const findAncestorStyle = (
  node: unknown,
  predicate: (style: Record<string, unknown>) => boolean,
): Record<string, unknown> | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style !== undefined && predicate(style)) return style
    current = current.parent as typeof current
  }
  return undefined
}

const findHintWrapperStyle = (textNode: unknown) =>
  findAncestorStyle(textNode, style => style.flexDirection === 'row' && style.gap === ACTION_GAP)

const findChipStyle = (textNode: unknown) =>
  findAncestorStyle(
    textNode,
    style => style.flexDirection === 'row' && style.borderRadius !== undefined,
  )

const findKeycapStyle = (keyTextNode: unknown) =>
  findAncestorStyle(
    keyTextNode,
    style =>
      style.borderWidth === 1 &&
      style.flexDirection === undefined &&
      style.borderRadius !== undefined,
  )

describe('<KeyHintCapsule> width fit', () => {
  test('ellipsizes the long wording in one line while every key badge keeps its width', async () => {
    await renderWithProviders(<KeyHintCapsule hints={SEARCH_SUGGESTION_AND_RESULT_HINTS} />)

    const wording = screen.getByText(LONG_WORDING)

    expect(wording.props.numberOfLines).toBe(1)
    expect(wording.props.ellipsizeMode).toBe('tail')
    expect(StyleSheet.flatten(wording.props.style)).toMatchObject({ flexShrink: 1, minWidth: 0 })

    expect(findKeycapStyle(screen.getByText('Tab'))).toMatchObject({ flexShrink: 0 })
    expect(findKeycapStyle(screen.getByText('↑/↓'))).toMatchObject({ flexShrink: 0 })
    expect(findHintWrapperStyle(wording)).toMatchObject({ flexShrink: 1, minWidth: 0 })
    expect(findHintWrapperStyle(screen.getByText('к плееру'))).toMatchObject({ flexShrink: 0 })
    expect(findChipStyle(wording)).toMatchObject({ maxWidth: '100%' })
  })

  test('tightens the vertical padding in the dense variant', async () => {
    await renderWithProviders(<KeyHintCapsule dense hints={SEARCH_SUGGESTION_AND_RESULT_HINTS} />)

    expect(findChipStyle(screen.getByText(LONG_WORDING))).toMatchObject({
      paddingVertical: INDENTS.lowest,
    })
  })
})
