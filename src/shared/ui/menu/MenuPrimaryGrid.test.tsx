import { screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { LightTheme } from '../theme/constants'
import { FONT_SIZES } from '../theme/themed'
import { MENU_GRID_GAP } from './menuConstants'
import { MenuPrimaryGrid } from './MenuPrimaryGrid'

const WRAPPED_LABEL = 'Избранное'
const BARE_LABEL = 'Поделиться'
const GRID_TEST_ID = 'menu-primary-grid'

const actions = [
  { icon: 'heart-outline' as const, label: WRAPPED_LABEL, onPress: jest.fn() },
  { icon: 'share-outline' as const, label: BARE_LABEL, onPress: jest.fn() },
]

const findFlexAncestor = (node: TestInstance) => {
  let current = node.parent
  while (current !== null) {
    const style = current.props.style ? StyleSheet.flatten(current.props.style) : {}
    if (style?.flex === 1) return current
    current = current.parent
  }
  return undefined
}

const findTileByLabel = (label: string) => {
  let current: null | TestInstance = screen.getByText(label)
  while (current !== null && current.props.accessibilityRole !== 'button') current = current.parent

  return current
}

const renderGrid = async (props?: {
  isLast?: boolean
  renderPrimaryAction?: (tile: ReactElement) => ReactElement
}) =>
  renderWithProviders(
    <MenuPrimaryGrid actions={actions} theme={LightTheme} onClose={jest.fn()} {...props} />,
  )

describe('<MenuPrimaryGrid>', () => {
  test('insets the grid 8px past the divider edges', async () => {
    await renderGrid()

    expect(screen.getByTestId(GRID_TEST_ID)).toHaveStyle({ paddingHorizontal: 12 })
  })

  test('spans tile content past the divider width and insets it vertically', async () => {
    await renderGrid()

    const tile = findTileByLabel(BARE_LABEL)

    expect(tile).not.toBeNull()
    if (tile === null) return
    const gridStyle = StyleSheet.flatten(screen.getByTestId(GRID_TEST_ID).props.style)
    const tileStyle = StyleSheet.flatten(tile.props.style)

    // The grid carries 12 (divider inset 20 minus the 8px outset) and the tile
    // adds no extra horizontal inset, so its content extends 8px past both
    // divider ends. Top has no padding (the container inset is the menu's top
    // gap — grid is the first element); bottom keeps 20+12 above the grid's
    // bottom divider.
    expect(gridStyle).toMatchObject({ paddingHorizontal: 12 })
    expect(tileStyle.paddingHorizontal).toBeUndefined()
    expect(tileStyle).toMatchObject({ paddingBottom: 32, paddingTop: 0 })
  })

  test('drops the tile bottom padding when the grid is the last element', async () => {
    await renderGrid({ isLast: true })

    const tile = findTileByLabel(BARE_LABEL)

    expect(tile).not.toBeNull()
    if (tile === null) return
    expect(StyleSheet.flatten(tile.props.style)).toMatchObject({
      paddingBottom: 0,
      paddingTop: 0,
    })
  })

  test('enables Android hyphenation on tile labels so long labels break cleanly', async () => {
    await renderGrid()

    expect(screen.getByText(BARE_LABEL).props.android_hyphenationFrequency).toBe('normal')
  })

  test('sizes tile labels 2px below the row title font size', async () => {
    await renderGrid()

    expect(screen.getByText(BARE_LABEL)).toHaveStyle({ fontSize: FONT_SIZES.md - 2 })
  })

  test('gives wrapped and bare tiles the same flex cell and a non-flex tile', async () => {
    await renderGrid({ renderPrimaryAction: tile => <View>{tile}</View> })

    for (const label of [WRAPPED_LABEL, BARE_LABEL]) {
      const tile = findTileByLabel(label)

      expect(tile).not.toBeNull()
      if (tile === null) continue
      expect(StyleSheet.flatten(tile.props.style)).not.toHaveProperty('flex')
      expect(findFlexAncestor(tile)).toBeDefined()
    }
  })

  test('separates the tiles with a 10px column gap', async () => {
    await renderGrid()

    expect(StyleSheet.flatten(screen.getByTestId(GRID_TEST_ID).props.style)).toMatchObject({
      columnGap: MENU_GRID_GAP,
    })
    expect(MENU_GRID_GAP).toBe(10)
  })

  test('renders soft-hyphenated labels and strips the hyphens from the accessible name', async () => {
    await renderWithProviders(
      <MenuPrimaryGrid
        theme={LightTheme}
        onClose={jest.fn()}
        actions={[
          { icon: 'add-circle', label: 'До\u00ADба\u00ADвить', onPress: jest.fn() },
          { icon: 'heart-outline', label: 'Из\u00ADбран\u00ADное', onPress: jest.fn() },
          { icon: 'share-outline', label: 'По\u00ADде\u00ADлить\u00ADся', onPress: jest.fn() },
        ]}
      />,
    )

    // The visible label carries the soft hyphens (break opportunities)...
    expect(screen.getByText('До\u00ADба\u00ADвить')).toBeTruthy()
    expect(screen.getByText('Из\u00ADбран\u00ADное')).toBeTruthy()
    expect(screen.getByText('По\u00ADде\u00ADлить\u00ADся')).toBeTruthy()
    // ...while screen readers get the plain label.
    expect(screen.getByLabelText('Добавить')).toBeTruthy()
    expect(screen.getByLabelText('Избранное')).toBeTruthy()
    expect(screen.getByLabelText('Поделиться')).toBeTruthy()
  })
})
