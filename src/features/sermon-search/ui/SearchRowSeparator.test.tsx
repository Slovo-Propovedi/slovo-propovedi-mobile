import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { renderWithProviders } from 'shared/mocks'
import { SearchRowSeparator } from './SearchRowSeparator'

const getSeparatorStyle = () => {
  const separator = screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.height === 1,
    { includeSelf: true },
  )[0]

  return StyleSheet.flatten(separator?.props.style)
}

describe('<SearchRowSeparator>', () => {
  test('starts at the default text column and runs flush to the right edge', async () => {
    await renderWithProviders(<SearchRowSeparator />)

    expect(getSeparatorStyle()).toMatchObject({
      marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
      marginRight: 0,
    })
    expect(TRACK_LIST_ITEM_SIZES.textColumnLeftOffset).toBe(86)
  })

  test('follows a wider row gutter, keeping the text column aligned', async () => {
    await renderWithProviders(<SearchRowSeparator rowGutter={24} />)

    // 24 gutter + 12 padding + 50 cover + 12 gap = 98.
    expect(getSeparatorStyle()).toHaveProperty('marginLeft', 98)
  })
})
