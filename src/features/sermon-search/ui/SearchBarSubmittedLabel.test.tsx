import { screen } from '@testing-library/react-native'
import { processColor, StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { EDGE_FADE_GRADIENT_TEST_ID } from 'shared/ui/marquee-text/marquee-styles'
import { SearchBarSubmittedLabel } from './SearchBarSubmittedLabel'

const CONTEXT = 'Слушать'
// The separator before «в» is a non-breaking space: the row is a flex container
// on web, where each Text becomes its own block box and CSS collapses a regular
// leading space (the bug read «верав Слушать»). NBSP is never collapsed.
const CONTEXT_SUFFIX = `\u00A0в ${CONTEXT}`
const LONG_QUERY = 'очень длинный запрос который заведомо не помещается в поле целиком'
const LABEL_FADE_TEST_ID = 'submitted-label-fade'

const renderLabel = (query: string) =>
  renderWithProviders(<SearchBarSubmittedLabel query={query} contextLabel={CONTEXT} />)

describe('<SearchBarSubmittedLabel>', () => {
  test('renders the whole label even when it overflows the field', async () => {
    await renderLabel(LONG_QUERY)

    // Nothing is dropped from the tree: the row clips and fades, it does not
    // shorten the query or the suffix.
    expect(screen.getByText(LONG_QUERY, { includeHiddenElements: true })).toBeTruthy()
    expect(screen.getByText(CONTEXT_SUFFIX, { includeHiddenElements: true })).toBeTruthy()
  })

  test('keeps a non-collapsing space between the query and the context on web', async () => {
    await renderLabel('вера')

    const suffix = screen.getByText(CONTEXT_SUFFIX, { includeHiddenElements: true })

    // Pin the mechanism: the suffix really starts with U+00A0. On web the two
    // Texts are separate block boxes in a flex row, so a regular leading space
    // is stripped at the start of the line; NBSP survives CSS collapsing.
    expect(suffix.props.children).toBe(CONTEXT_SUFFIX)
  })

  test('clips both texts instead of drawing an ellipsis', async () => {
    await renderLabel(LONG_QUERY)

    const query = screen.getByText(LONG_QUERY, { includeHiddenElements: true })
    const suffix = screen.getByText(CONTEXT_SUFFIX, { includeHiddenElements: true })

    expect(query.props.ellipsizeMode).toBe('clip')
    expect(suffix.props.ellipsizeMode).toBe('clip')
    expect(query.props.numberOfLines).toBe(1)
    expect(suffix.props.numberOfLines).toBe(1)
  })

  test('masks the trailing edge with the mini-player fade', async () => {
    await renderLabel(LONG_QUERY)

    expect(screen.getByTestId(LABEL_FADE_TEST_ID, { includeHiddenElements: true })).toBeTruthy()

    // Same mechanism and geometry as the mini player: a horizontal mask ramp,
    // opaque up to the fade strip and transparent at the right edge.
    const gradient = screen.getByTestId(EDGE_FADE_GRADIENT_TEST_ID, { includeHiddenElements: true })

    expect(gradient.props.startPoint).toEqual([0, 0])
    expect(gradient.props.endPoint).toEqual([1, 0])
    expect(gradient.props.colors).toEqual(['#000000', '#00000000'].map(processColor))
  })

  test('vertically centers the label row inside the full-height fade wrapper', async () => {
    await renderLabel(LONG_QUERY)

    const query = screen.getByText(LONG_QUERY, { includeHiddenElements: true })
    const row = query.parent

    expect(row).not.toBeNull()
    expect(StyleSheet.flatten(row?.props.style)).toMatchObject({
      alignItems: 'center',
      flexDirection: 'row',
    })

    const fade = screen.getByTestId(LABEL_FADE_TEST_ID, { includeHiddenElements: true })

    // The wrapper centers its content-height masked row vertically while
    // keeping the row full-width and left-aligned, so the fade stays pinned to
    // the field's right edge instead of the text's.
    expect(StyleSheet.flatten(fade.props.style)).toMatchObject({
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'flex-start',
    })
  })
})
