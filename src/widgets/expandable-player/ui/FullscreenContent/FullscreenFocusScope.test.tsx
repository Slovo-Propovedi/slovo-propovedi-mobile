import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { PressableButton } from 'shared/ui/pressable-button'
import { FullscreenFocusTrap, FullscreenTvFocusProviderRoot } from './FullscreenFocusScope'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'

const Probe = () => {
  const { claimsInitialFocus, mode, releaseInitialFocus } = useFullscreenTvInitialFocus()

  return (
    <PressableButton accessibilityLabel='probe' onPress={releaseInitialFocus}>
      <Text>{`${mode}:${claimsInitialFocus}`}</Text>
    </PressableButton>
  )
}

const renderScope = ({
  hasOpenOverlay = false,
  isExpanded = true,
}: {
  hasOpenOverlay?: boolean
  isExpanded?: boolean
} = {}) =>
  renderWithProviders(
    <FullscreenTvFocusProviderRoot isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
      <FullscreenFocusTrap>
        <Probe />
      </FullscreenFocusTrap>
    </FullscreenTvFocusProviderRoot>,
  )

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  ) ?? []

describe('<FullscreenFocusTrap> and TV focus provider', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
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
    await renderScope()

    expect(findFocusGuide()).toHaveLength(1)
  })

  test('leaves the player untouched off TV and desktop web', async () => {
    await renderScope()

    expect(findFocusGuide()).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('none:false')
  })

  test('arms the TV play focus on expand and spends it on first focus', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const { rerender } = await renderScope({ isExpanded: false })

    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:false')

    const tree = (isExpanded: boolean, hasOpenOverlay = false) => (
      <FullscreenTvFocusProviderRoot isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
        <FullscreenFocusTrap>
          <Probe />
        </FullscreenFocusTrap>
      </FullscreenTvFocusProviderRoot>
    )
    await rerender(tree(true))
    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:true')

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'probe' }))
    })
    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:false')

    await rerender(tree(true))
    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:false')

    await rerender(tree(false))
    await rerender(tree(true))
    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:true')
  })

  test('skips the claim when the fullscreen opens with an overlay', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderScope({ hasOpenOverlay: true })

    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:false')
  })

  test('skips the claim when the fullscreen opens collapsed', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderScope({ isExpanded: false })

    expect(screen.getByRole('button', { name: 'probe' })).toHaveTextContent('tv:false')
  })
})
