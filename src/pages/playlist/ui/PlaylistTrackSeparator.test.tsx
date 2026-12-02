import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'

jest.mock('entities/track-list', () => ({
  createTracksListStyles: () => ({
    divider: { backgroundColor: '#000', height: 1, marginLeft: 86, marginRight: 0 },
  }),
}))

const getDividerStyle = async (rightInset?: number) => {
  const { container } = await renderWithProviders(
    <PlaylistTrackSeparator color='#123456' rightInset={rightInset} />,
  )
  const dividers = container.queryAll(node => StyleSheet.flatten(node.props.style)?.height === 1)
  if (dividers.length !== 1) throw new Error('separator was not rendered once')

  return StyleSheet.flatten(dividers[0].props.style)
}

describe('<PlaylistTrackSeparator>', () => {
  test('keeps the default flush-right divider for other surfaces', async () => {
    expect(await getDividerStyle()).toMatchObject({ marginLeft: 86, marginRight: 0 })
  })

  test('stops at the slider gutter on the playlist surface', async () => {
    expect(await getDividerStyle(24)).toMatchObject({ marginLeft: 86, marginRight: 24 })
  })
})
