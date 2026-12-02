import { screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistTrackList } from './PlaylistTrackList'

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useScreenChromePadding: () => ({ bottomChromeHeight: 0, topChromeHeight: 0 }),
}))

describe('<PlaylistTrackList>', () => {
  test('the pull only measures distance: nothing in the tree is translated', async () => {
    const { container } = await renderWithProviders(
      <PlaylistTrackList
        data={[]}
        style={{ flex: 1 }}
        emptyMessage='Пусто'
        onScroll={jest.fn()}
        renderItem={() => null}
        pullGesture={Gesture.Pan()}
        headerElement={<Text>Заголовок</Text>}
      />,
    )
    const translated = container.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.transform !== undefined
    })

    expect(translated).toHaveLength(0)
  })

  test('colors the empty message from the palette', async () => {
    await renderWithProviders(
      <PlaylistTrackList
        data={[]}
        style={{ flex: 1 }}
        emptyMessage='Пусто'
        onScroll={jest.fn()}
        renderItem={() => null}
        pullGesture={Gesture.Pan()}
        headerElement={<Text>Заголовок</Text>}
        emptyMessageColor='rgba(255, 255, 255, 0.75)'
      />,
    )

    expect(screen.getByText('Пусто')).toHaveStyle({ color: 'rgba(255, 255, 255, 0.75)' })
  })
})
