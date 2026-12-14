import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { PLAYER_CHIP, PLAYER_SIZES, withAlpha } from 'shared/ui/theme'
import { repeatModeAtom } from '../model'
import { PlayerRepeatToggle } from './PlayerRepeatToggle'

const mockRepeatIconSpy = jest.fn()

jest.mock('../lib/PlayerService', () => ({
  playerService: { setRepeatMode: jest.fn() },
}))

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')
  return {
    ...Actual,
    MaterialCommunityIcons: (props: Record<string, unknown>) => {
      mockRepeatIconSpy(props)
      return <Actual.MaterialCommunityIcons {...props} />
    },
  }
})

const OFF_LABEL = 'Повтор: выключен'
// The toggle's own gray; the wide mini-player overrides it with the theme color.
const DEFAULT_INACTIVE_COLOR = '#9ca3af'
const EXPLICIT_INACTIVE_COLOR = '#123456'
const WIDE_ICON_SIZE = 18
const CONTROL_CHIP_FILL = withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.activeAlpha)

const paintedChips = () =>
  screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === CONTROL_CHIP_FILL,
  ) ?? []

describe('<PlayerRepeatToggle>', () => {
  beforeEach(() => {
    mockRepeatIconSpy.mockClear()
  })

  test('the off glyph falls back to the built-in gray instead of the theme accent', async () => {
    const { getByRole } = await renderWithProviders(<PlayerRepeatToggle />)

    expect(getByRole('button', { name: OFF_LABEL })).toBeTruthy()
    expect(mockRepeatIconSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ color: DEFAULT_INACTIVE_COLOR, name: 'repeat-off' }),
    )
  })

  test('an explicit inactiveColor overrides the default gray', async () => {
    await renderWithProviders(<PlayerRepeatToggle inactiveColor={EXPLICIT_INACTIVE_COLOR} />)

    expect(mockRepeatIconSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ color: EXPLICIT_INACTIVE_COLOR }),
    )
  })

  test('defaults to the uniform secondary player glyph size', async () => {
    await renderWithProviders(<PlayerRepeatToggle />)

    expect(mockRepeatIconSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: PLAYER_SIZES.fullscreenSecondaryIconSize }),
    )
  })

  test('an explicit size overrides the fullscreen glyph size', async () => {
    await renderWithProviders(<PlayerRepeatToggle size={WIDE_ICON_SIZE} />)

    expect(mockRepeatIconSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: WIDE_ICON_SIZE }),
    )
  })

  test('paints the active circle only while repeat mode is on', async () => {
    const { ctx } = await renderWithProviders(<PlayerRepeatToggle showActiveCircle />)

    expect(paintedChips()).toHaveLength(0)

    await act(async () => {
      repeatModeAtom(ctx, 'queue')
    })

    expect(paintedChips()).toHaveLength(1)
  })

  test('keeps the toggle bare outside the fullscreen variant', async () => {
    const { ctx } = await renderWithProviders(<PlayerRepeatToggle />)

    await act(async () => {
      repeatModeAtom(ctx, 'queue')
    })

    expect(paintedChips()).toHaveLength(0)
  })

  test('forwards the native D-pad focus target to its button', async () => {
    const ctx = createCtx()
    repeatModeAtom(ctx, 'off')
    const { getByRole } = await renderWithProviders(
      <PlayerRepeatToggle
        dpadFocus={{ focusable: false, hasTVPreferredFocus: true, nextFocusLeft: 7 }}
      />,
      { ctx },
    )

    const button = getByRole('button', { name: OFF_LABEL })

    expect(button.props.focusable).toBe(false)
    expect(button.props.hasTVPreferredFocus).toBe(true)
    expect(button.props.nextFocusLeft).toBe(7)
  })
})
