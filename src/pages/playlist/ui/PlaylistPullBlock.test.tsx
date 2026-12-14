import { StyleSheet, Text } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPullBlock } from './PlaylistPullBlock'

const RESERVE = 158

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const renderBlock = async (contentPull: number, reserveHeight = RESERVE) =>
  renderWithProviders(
    <PlaylistPullBlock reserveHeight={reserveHeight} contentPull={shared(contentPull)}>
      <Text>Блок</Text>
    </PlaylistPullBlock>,
  )

const translationOf = async (contentPull: number, reserveHeight = RESERVE) => {
  const { getByText } = await renderBlock(contentPull, reserveHeight)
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

  test('rests at zero when the pull mirror is unresolved', async () => {
    expect(await translationOf(Number.NaN)).toBe(0)
    expect(await translationOf(Number.POSITIVE_INFINITY)).toBe(0)
  })

  test('rests at zero when the reserve is unresolved or negative', async () => {
    expect(await translationOf(0, Number.NaN)).toBe(0)
    expect(await translationOf(42, Number.NaN)).toBe(0)
    expect(await translationOf(42, -10)).toBe(0)
  })
})
