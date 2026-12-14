import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenFocusScope } from './FullscreenFocusScope'
import { PlayerControlsRow } from './PlayerControlsRow'

const PLAY_LABEL = 'play'

let mockHasFinePointer = false
const mockSermonControlsProps = jest.fn()
const mockPlayNode = { focus: jest.fn() }

jest.mock('shared/lib/hooks/useHasFinePointer', () => ({
  useHasFinePointer: () => mockHasFinePointer,
}))

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children }: { children: ReactNode }) => children,
}))

jest.mock('entities/player', () => {
  const { useLayoutEffect } = jest.requireActual('react')
  const { PressableButton } = jest.requireActual('shared/ui/pressable-button')

  return {
    SermonPlayerControls: (props: { focusSlots?: { play?: DpadFocusTarget } }) => {
      mockSermonControlsProps(props)
      const { ref, ...focusProps } = props.focusSlots?.play ?? {}

      useLayoutEffect(() => {
        if (typeof ref !== 'function') return

        ref(mockPlayNode as never)
        return () => ref(null)
      }, [ref])

      return <PressableButton {...focusProps} accessibilityLabel={PLAY_LABEL} />
    },
  }
})

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  ) ?? []

const renderRow = ({
  hasOpenOverlay = false,
  isExpanded = true,
}: {
  hasOpenOverlay?: boolean
  isExpanded?: boolean
} = {}) =>
  renderWithProviders(
    <FullscreenFocusScope isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
      <PlayerControlsRow
        stopSeek={jest.fn()}
        startSeek={jest.fn()}
        styles={createStyles(LightTheme)}
      />
    </FullscreenFocusScope>,
  )

const getPlay = () => screen.getByRole('button', { name: PLAY_LABEL })

const getLastFocusSlots = () =>
  mockSermonControlsProps.mock.calls.at(-1)?.[0]?.focusSlots as
    { play?: DpadFocusTarget } | undefined

describe('<FullscreenFocusScope> initial focus', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    mockHasFinePointer = false
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    jest.replaceProperty(Platform, 'OS', 'ios')
    jest.clearAllMocks()
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('traps D-pad focus inside the fullscreen player on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderRow()

    expect(findFocusGuide()).toHaveLength(1)
  })

  test('leaves the player untouched off TV and desktop web', async () => {
    await renderRow()

    expect(findFocusGuide()).toHaveLength(0)
    expect(getLastFocusSlots()).toBeUndefined()
    expect(mockPlayNode.focus).not.toHaveBeenCalled()
  })

  test('arms the TV play focus after mount and spends it on first focus', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const { rerender } = await renderRow()

    expect(getPlay().props.hasTVPreferredFocus).toBe(true)

    await fireEvent(getPlay(), 'focus')

    expect(getPlay().props.hasTVPreferredFocus).toBe(false)

    await rerender(
      <FullscreenFocusScope isExpanded hasOpenOverlay={false}>
        <PlayerControlsRow
          stopSeek={jest.fn()}
          startSeek={jest.fn()}
          styles={createStyles(LightTheme)}
        />
      </FullscreenFocusScope>,
    )

    expect(getPlay().props.hasTVPreferredFocus).toBe(false)
  })

  test('does not make the TV claim a tab focus prop on desktop web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    mockHasFinePointer = true
    await renderRow()

    expect(getPlay().props.hasTVPreferredFocus).toBe(false)
  })

  test('desktop web moves real focus onto the play button once after open', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    mockHasFinePointer = true
    const { rerender } = await renderRow()

    expect(mockPlayNode.focus).toHaveBeenCalledTimes(1)

    await rerender(
      <FullscreenFocusScope isExpanded hasOpenOverlay={false}>
        <PlayerControlsRow
          stopSeek={jest.fn()}
          startSeek={jest.fn()}
          styles={createStyles(LightTheme)}
        />
      </FullscreenFocusScope>,
    )

    expect(mockPlayNode.focus).toHaveBeenCalledTimes(1)
  })

  test('web without a fine pointer does not claim the play focus', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    mockHasFinePointer = false
    await renderRow()

    expect(mockPlayNode.focus).not.toHaveBeenCalled()
    expect(getLastFocusSlots()).toBeUndefined()
  })

  test('skips the claim when the fullscreen opens with an overlay', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderRow({ hasOpenOverlay: true })

    expect(getPlay().props.hasTVPreferredFocus).toBe(false)
  })

  test('skips the claim when the fullscreen opens collapsed', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderRow({ isExpanded: false })

    expect(getPlay().props.hasTVPreferredFocus).toBe(false)
  })
})
