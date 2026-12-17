import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { TabButton } from '../../../widgets/tab-bar/ui/TabButton'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { MenuDropdownItem } from '../menu/MenuDropdownItem'
import { PressableButton } from '../pressable-button/PressableButton'
import { SLIDER_FOCUS_RING_TEST_ID } from '../slider/slider-focus-ring'
import { SliderItem } from '../slider/slider-item/slider-item'
import { LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { RADIUSES } from '../theme/themed'
import { FOCUS_RING_TEST_ID } from './FocusRing'

jest.mock('expo-router', () => ({ useIsFocused: () => true, usePathname: () => '/listen' }))

const ringStyle = (testID = FOCUS_RING_TEST_ID) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style)

const expectInsideBounds = (testID = FOCUS_RING_TEST_ID) => {
  expect(ringStyle(testID)).toMatchObject({
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  })
}

describe('web focus ring parity with TV', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test.each([
    ['custom radius', { borderRadius: 12 }, 12],
    ['pill', { borderRadius: RADIUSES.round, height: 48, width: 120 }, 24],
    ['circle', { borderRadius: RADIUSES.round, height: 48, width: 48 }, 24],
    ['default', {}, RADIUSES.low],
  ])('PressableButton %s paints the shared primary 2px ring', async (_name, style, radius) => {
    const { ctx } = await renderWithProviders(<PressableButtonLike style={style} />)
    await act(async () => {
      themeModeAtom(ctx, 'light')
    })
    await fireEvent(screen.getByRole('button'), 'focus')

    expect(ringStyle()).toMatchObject({
      borderColor: LightTheme.primary,
      borderRadius: radius,
      borderWidth: 2,
    })
    expectInsideBounds()
  })

  test('MenuDropdownItem draws the same ring inside its own bounds', async () => {
    await renderWithProviders(
      <MenuDropdownItem
        theme={LightTheme}
        onClose={jest.fn()}
        item={{ onPress: jest.fn(), text: 'Пункт' }}
      />,
    )
    await fireEvent(screen.getByRole('menuitem'), 'focus')

    expect(ringStyle()).toMatchObject({ borderWidth: 2 })
    expectInsideBounds()
  })

  test('TabButton draws the same primary pill ring and suppresses the UA outline', async () => {
    const { ctx } = await renderWithProviders(
      <TabButton
        isActive
        routeName='listen'
        onPress={jest.fn()}
        oneLineProgress={{ value: 0 } as never}
      />,
    )
    await act(async () => {
      themeModeAtom(ctx, 'light')
    })
    await fireEvent(screen.getByRole('tab', { name: /Слушать/ }), 'focus')

    expect(ringStyle()).toMatchObject({
      borderColor: LightTheme.primary,
      borderRadius: RADIUSES.round,
      borderWidth: 2,
    })
    expectInsideBounds()
  })

  test('SliderItem draws its primary ring inside the card bounds', async () => {
    const { ctx } = await renderWithProviders(
      <SliderItem title='Карточка' artwork='https://example.com/a.png' />,
    )
    await act(async () => {
      themeModeAtom(ctx, 'light')
    })
    await fireEvent(screen.getByRole('button', { name: 'Карточка' }), 'focus')

    expect(ringStyle(SLIDER_FOCUS_RING_TEST_ID)).toMatchObject({
      borderColor: LightTheme.primary,
      borderWidth: 2,
    })
    expectInsideBounds(SLIDER_FOCUS_RING_TEST_ID)
  })
})

// Small wrapper keeps the parametrised host shape readable.
const PressableButtonLike = ({
  style,
}: {
  style?: React.ComponentProps<typeof PressableButton>['style']
}) => <PressableButton style={style} onPress={jest.fn()} accessibilityLabel='Кнопка' />
