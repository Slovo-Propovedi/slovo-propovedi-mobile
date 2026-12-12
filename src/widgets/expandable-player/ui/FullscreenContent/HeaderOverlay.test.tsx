import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { COLORS, INDENTS, LightTheme, RADIUSES, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { HeaderOverlay } from './HeaderOverlay'

jest.mock('features/onboarding', () => {
  const { Text } = jest.requireActual('react-native')

  return { HelpHeaderButton: () => <Text>help</Text> }
})
jest.mock('./StopAllCachingButton', () => ({ StopAllCachingButton: () => null }))

const LEFT_INSET = 24
const RIGHT_INSET = 36
const TOP_INSET = 8
const CLOSE_LABEL = 'Свернуть плеер'
const HELP_TEXT = 'help'
const RETIRED_PLATE_LABEL = 'следующая проповедь'
const GRABBER_WIDTH = 48
const GRABBER_HEIGHT = 4
const GRABBER_FILL = withAlpha(COLORS.white, 0.5)

const renderOverlay = () =>
  render(
    <HeaderOverlay
      styles={createStyles(LightTheme)}
      insets={{ left: LEFT_INSET, right: RIGHT_INSET, top: TOP_INSET }}
    />,
  )

describe('<HeaderOverlay> lateral safe-area insets', () => {
  test('no longer renders the close chevron', async () => {
    const { queryByLabelText } = await renderOverlay()

    expect(queryByLabelText(CLOSE_LABEL)).toBeNull()
  })

  test('pushes the help button in from the right safe area', async () => {
    const { getByText } = await renderOverlay()

    const helpButton = getByText(HELP_TEXT).parent

    expect(StyleSheet.flatten(helpButton?.props.style).right).toBe(RIGHT_INSET + INDENTS.medium)
  })

  test('does not render the removed next-sermon plate', async () => {
    const { queryByText } = await renderOverlay()

    expect(queryByText(RETIRED_PLATE_LABEL)).toBeNull()
  })
})

describe('<HeaderOverlay> grabber', () => {
  test('paints a centered visual pill just under the top inset', async () => {
    await renderOverlay()

    const pill = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.width === GRABBER_WIDTH && style?.height === GRABBER_HEIGHT
    })[0]
    const style = StyleSheet.flatten(pill?.props.style)
    const anchorStyle = StyleSheet.flatten(pill?.parent?.props.style)

    expect(pill).toBeTruthy()
    expect(style.backgroundColor).toBe(GRABBER_FILL)
    expect(style.borderRadius).toBe(RADIUSES.round)
    expect(anchorStyle.top).toBe(TOP_INSET + INDENTS.lowest)
    expect(anchorStyle.alignItems).toBe('center')
    expect(anchorStyle.pointerEvents).toBe('none')
  })
})
