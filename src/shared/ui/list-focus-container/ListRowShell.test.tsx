import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { INDENTS, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'
import { LIST_ROW_TINT_TEST_ID, ListRowShell } from './ListRowShell'

const ROW_LABEL = 'Строка списка'
const FOCUSED_ALPHA = 0.12
const ACTIVE_ALPHA = 0.12

const renderShell = async (props: Partial<React.ComponentProps<typeof ListRowShell>> = {}) => {
  const result = await renderWithProviders(
    <ListRowShell onPress={jest.fn()} accessibilityLabel={ROW_LABEL} {...props}>
      <Text>{ROW_LABEL}</Text>
    </ListRowShell>,
  )
  await act(async () => {
    themeModeAtom(result.ctx, 'light')
  })
  return result
}

const getRow = () => screen.getByRole('button', { name: ROW_LABEL })

describe('<ListRowShell>', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps the row box full-bleed with the gutter folded into the content inset', async () => {
    await renderShell()

    const style = StyleSheet.flatten(getRow().props.style)
    expect(style.paddingHorizontal).toBe(INDENTS.middle + INDENTS.middle)
    expect(style.marginHorizontal).toBeUndefined()
  })

  test('folds a custom gutter into the content inset when given', async () => {
    await renderShell({ gutter: INDENTS.high })

    const style = StyleSheet.flatten(getRow().props.style)
    expect(style.paddingHorizontal).toBe(INDENTS.high + INDENTS.middle)
    expect(style.marginHorizontal).toBeUndefined()
  })

  test('lets the consumer style override the content inset', async () => {
    await renderShell({ style: { paddingHorizontal: 0 } })

    expect(getRow()).toHaveStyle({ paddingHorizontal: 0 })
  })

  test('paints the focus highlight as a gutter-inset overlay', async () => {
    await renderShell({ gutter: INDENTS.high, listFocus: { highlighted: true, tabIndex: 0 } })

    const tintStyle = StyleSheet.flatten(screen.getByTestId(LIST_ROW_TINT_TEST_ID).props.style)
    expect(tintStyle).toMatchObject({
      backgroundColor: withAlpha(LightTheme.primary, FOCUSED_ALPHA),
      left: INDENTS.high,
      right: INDENTS.high,
    })
    expect(StyleSheet.flatten(getRow().props.style).backgroundColor).toBeUndefined()
  })

  test('paints the menu-open active tint when active and not highlighted', async () => {
    await renderShell({ isActive: true })

    const activeTint = StyleSheet.flatten(screen.getByTestId(LIST_ROW_TINT_TEST_ID).props.style)
    expect(activeTint).toMatchObject({
      backgroundColor: withAlpha(LightTheme.text, ACTIVE_ALPHA),
      left: INDENTS.middle,
      right: INDENTS.middle,
    })
  })

  test('lets the focus highlight win over the active tint', async () => {
    await renderShell({ isActive: true, listFocus: { highlighted: true, tabIndex: 0 } })

    const tints = screen.getAllByTestId(LIST_ROW_TINT_TEST_ID)
    expect(tints).toHaveLength(1)
    expect(StyleSheet.flatten(tints[0].props.style).backgroundColor).toBe(
      withAlpha(LightTheme.primary, FOCUSED_ALPHA),
    )
  })

  test('stays flat without a highlight or an active state', async () => {
    await renderShell()

    expect(screen.queryByTestId(LIST_ROW_TINT_TEST_ID)).toBeNull()
  })

  test('draws the focus ring inset by the row gutter', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderShell({ gutter: INDENTS.high, listFocus: { highlighted: true, tabIndex: 0 } })
      await fireEvent(getRow(), 'focus')

      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderRadius: RADIUSES.low,
        borderWidth: 2,
      })
      expect(
        StyleSheet.flatten(
          (ring.parent as { props: { style?: StyleProp<ViewStyle> } }).props.style,
        ),
      ).toMatchObject({ bottom: 0, left: INDENTS.high, right: INDENTS.high, top: 0 })
    } finally {
      restorePlatform.restore()
    }
  })
})
