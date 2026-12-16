import { createRef, type ReactNode } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { PlaylistHeaderMenuButton } from './PlaylistHeaderMenuButton'

const mockDotsIcon = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    MaterialCommunityIcons: (props: { color?: string; name: string; size?: number }) => {
      mockDotsIcon(props)

      return <Text>{props.name}</Text>
    },
  }
})

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children }: { children: ReactNode }) => children,
}))

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return {
    ...actual,
    useTheme: () => ({ currentTheme: actual.LightTheme }),
  }
})

const LABEL = 'Меню плейлиста'

const renderButton = (iconColor?: string) =>
  renderWithProviders(
    <PlaylistHeaderMenuButton
      onPress={jest.fn()}
      iconColor={iconColor}
      accessibilityLabel={LABEL}
      buttonRef={createRef<ViewInstance>()}
    />,
  )

describe('<PlaylistHeaderMenuButton> D-pad focus', () => {
  test('applies the sheet menu focus routes to the trigger button', async () => {
    const ref = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <PlaylistHeaderMenuButton
        onPress={jest.fn()}
        accessibilityLabel={LABEL}
        buttonRef={createRef<ViewInstance>()}
        dpadFocus={{ nextFocusDown: 77, nextFocusUp: 66, ref }}
      />,
    )

    const button = getByLabelText(LABEL)
    expect(button.props.nextFocusDown).toBe(77)
    expect(button.props.nextFocusUp).toBe(66)
    expect(ref).toHaveBeenCalled()
  })
})

describe('<PlaylistHeaderMenuButton> size', () => {
  beforeEach(() => {
    mockDotsIcon.mockClear()
  })

  test('matches the row menu glyph size', async () => {
    await renderButton()

    expect(mockDotsIcon).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'dots-horizontal', size: PLAYLIST_DOTS_ICON_SIZE }),
    )
  })

  test('uses the shared minimum touch box of the row menu buttons', async () => {
    const { getByLabelText } = await renderButton()
    const button = getByLabelText(LABEL)
    const style = button.props.style
    const resolved = typeof style === 'function' ? style({ pressed: false }) : style

    expect(StyleSheet.flatten(resolved)).toMatchObject({
      height: MIN_TOUCH_TARGET,
      width: MIN_TOUCH_TARGET,
    })
  })
})

describe('<PlaylistHeaderMenuButton> tint', () => {
  beforeEach(() => {
    mockDotsIcon.mockClear()
  })

  test('defaults to the themed row-menu token instead of a hardcoded black', async () => {
    await renderButton()

    expect(mockDotsIcon).toHaveBeenLastCalledWith(
      expect.objectContaining({ color: LightTheme.textMuted }),
    )
  })

  test('keeps an explicit palette tint when one is provided', async () => {
    await renderButton('#abcdef')

    expect(mockDotsIcon).toHaveBeenLastCalledWith(expect.objectContaining({ color: '#abcdef' }))
  })
})
