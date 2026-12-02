import { fireEvent, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED, WIDE_TAB_ISLAND_HEIGHT } from 'shared/ui/layout'
import { SearchFieldCancelButton } from './SearchFieldCancelButton'

const CANCEL_LABEL = 'Закрыть поиск'
const SLOT_ID = 'search-cancel-slot'

const mockIoniconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  const actual = jest.requireActual('@expo/vector-icons')

  return {
    ...actual,
    Ionicons: (props: { name: string; size: number }) => {
      mockIoniconsSpy(props)

      return <Text>{props.name}</Text>
    },
  }
})

const renderButton = async (
  isActive: boolean,
  progressValue = isActive ? 1 : 0,
  size: number = TAB_BAR_ISLAND_HEIGHT_EXPANDED,
) => {
  const progress = makeMutable(progressValue)
  const onPress = jest.fn()
  const buildElement = (active: boolean) => (
    <SearchFieldCancelButton size={size} onPress={onPress} isActive={active} progress={progress} />
  )
  const result = await renderWithProviders(buildElement(isActive))

  return { ...result, buildElement, onPress, progress }
}

const getSlot = () => screen.getByTestId(SLOT_ID, { includeHiddenElements: true })

describe('<SearchFieldCancelButton>', () => {
  test('renders an accessible cancel control', async () => {
    await renderButton(true)

    expect(screen.getByLabelText(CANCEL_LABEL)).toBeTruthy()
  })

  test('fills the circle with a thin close glyph', async () => {
    await renderButton(true)

    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        size: Math.round(TAB_BAR_ISLAND_HEIGHT_EXPANDED * 0.8),
      }),
    )
  })

  test('sizes the circle and glyph from the wide island height', async () => {
    await renderButton(true, 1, WIDE_TAB_ISLAND_HEIGHT)

    expect(screen.getByLabelText(CANCEL_LABEL)).toHaveStyle({
      height: WIDE_TAB_ISLAND_HEIGHT,
      width: WIDE_TAB_ISLAND_HEIGHT,
    })
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ size: Math.round(WIDE_TAB_ISLAND_HEIGHT * 0.8) }),
    )
  })

  test('calls onPress when active', async () => {
    const { onPress } = await renderButton(true)

    await fireEvent.press(screen.getByLabelText(CANCEL_LABEL))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('keeps its own touch target and reads the row morph progress', async () => {
    const { buildElement, progress, rerender } = await renderButton(true)

    expect(getSlot()).toHaveStyle({ opacity: 1 })
    expect(screen.getByLabelText(CANCEL_LABEL)).toHaveStyle({
      height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
      width: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
    })

    progress.value = 0.5
    await rerender(buildElement(true))

    // Opacity is an animated style sourced from the row clock, not local state.
    expect(getSlot()).toHaveStyle({ opacity: 0.5 })
  })

  test('collapses its slot entirely when inactive', async () => {
    const { onPress } = await renderButton(false)
    const button = screen.getByLabelText(CANCEL_LABEL, { includeHiddenElements: true })

    // Fully transparent, clipped by the field margin animation, and untouchable:
    // the field must reach the same right margin as the scope pill.
    expect(getSlot()).toHaveStyle({ opacity: 0 })
    expect(button).toBeDisabled()

    await fireEvent.press(button)

    expect(onPress).not.toHaveBeenCalled()
  })

  test('hides the inactive circle from assistive technology', async () => {
    await renderButton(false)

    // The collapsed circle is not a disabled control the user must tab past:
    // it is absent from the accessibility tree until the field is live.
    expect(screen.queryByLabelText(CANCEL_LABEL)).toBeNull()
  })

  test('keeps the web pointer-down from blurring the field before the click lands', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderButton(true)
      const event = { preventDefault: jest.fn() }

      await fireEvent(screen.getByLabelText(CANCEL_LABEL), 'pointerDown', event)

      expect(event.preventDefault).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('leaves the native pointer-down untouched', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderButton(true)
      const event = { preventDefault: jest.fn() }

      await fireEvent(screen.getByLabelText(CANCEL_LABEL), 'pointerDown', event)

      expect(event.preventDefault).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })
})
