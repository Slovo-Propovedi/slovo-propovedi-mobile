import { StyleSheet, Text } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPullBlock } from './PlaylistPullBlock'

const RESERVE = 158

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const renderBlock = async (contentPull: number) =>
  renderWithProviders(
    <PlaylistPullBlock reserveHeight={RESERVE} contentPull={shared(contentPull)}>
      <Text>Блок</Text>
    </PlaylistPullBlock>,
  )

const translationOf = async (contentPull: number) => {
  const { getByText } = await renderBlock(contentPull)
  const style = StyleSheet.flatten(getByText('Блок').parent?.props.style)
  const transform = style?.transform as Array<{ translateY?: number }> | undefined

  return transform?.[0]?.translateY
}

describe('<PlaylistPullBlock>', () => {
  test('rests at zero when there is no pull', async () => {
    expect(await translationOf(0)).toBe(0)
  })

  test('follows the pull translation', async () => {
    expect(await translationOf(42)).toBe(42)
  })

  test('clamps the frozen pose to the cover reserve, like the hero', async () => {
    expect(await translationOf(RESERVE * 10)).toBe(RESERVE)
  })
})
