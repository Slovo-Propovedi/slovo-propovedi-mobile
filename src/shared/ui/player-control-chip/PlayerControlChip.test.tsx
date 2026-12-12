import { render, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { MIN_TOUCH_TARGET, PLAYER_CHIP, PLAYER_SIZES, RADIUSES, withAlpha } from '../theme'
import { PlayerControlChip } from './PlayerControlChip'

// Chip recipe: control = glyph + 5dp pad per side, favorite = glyph + 3dp.
const CONTROL_SIZE = PLAYER_SIZES.fullscreenSecondaryIconSize + 10
const FAVORITE_SIZE = PLAYER_SIZES.fullscreenSecondaryIconSize + 6

type ChipVariant = 'control' | 'favorite'

const renderChip = (variant?: ChipVariant, visible?: boolean) =>
  render(
    <PlayerControlChip variant={variant} visible={visible}>
      <Text>glyph</Text>
    </PlayerControlChip>,
  )

const chipStyle = () => StyleSheet.flatten(screen.getByText('glyph').parent?.props.style)

describe('<PlayerControlChip> variants', () => {
  test('paints the active-control chip: 35dp, white at half alpha', async () => {
    await renderChip()

    expect(chipStyle()).toMatchObject({
      backgroundColor: withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.activeAlpha),
      borderRadius: RADIUSES.round,
      height: CONTROL_SIZE,
      width: CONTROL_SIZE,
    })
  })

  test('paints the favorites chip: 31dp, white at quarter alpha', async () => {
    await renderChip('favorite')

    expect(chipStyle()).toMatchObject({
      backgroundColor: withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.favoriteAlpha),
      borderRadius: RADIUSES.round,
      height: FAVORITE_SIZE,
      width: FAVORITE_SIZE,
    })
  })
})

describe('<PlayerControlChip> visibility', () => {
  test('keeps the active-control box transparent while hidden', async () => {
    await renderChip(undefined, false)

    expect(chipStyle()).toMatchObject({ height: CONTROL_SIZE, width: CONTROL_SIZE })
    expect(chipStyle().backgroundColor).toBeUndefined()
    expect(chipStyle().borderRadius).toBeUndefined()
  })

  test('keeps the favorites box transparent while hidden', async () => {
    await renderChip('favorite', false)

    expect(chipStyle()).toMatchObject({ height: FAVORITE_SIZE, width: FAVORITE_SIZE })
    expect(chipStyle().backgroundColor).toBeUndefined()
  })

  test('keeps both chips smaller than the 48dp touch target they sit inside', () => {
    // The consumer IconButton owns the 48dp target; the chip paints only the ink.
    expect(CONTROL_SIZE).toBeLessThan(MIN_TOUCH_TARGET)
    expect(FAVORITE_SIZE).toBeLessThan(MIN_TOUCH_TARGET)
  })
})
