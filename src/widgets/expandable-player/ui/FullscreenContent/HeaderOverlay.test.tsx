import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { INDENTS, LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { HeaderOverlay } from './HeaderOverlay'

jest.mock('features/onboarding', () => {
  const { Text } = jest.requireActual('react-native')

  return { HelpHeaderButton: () => <Text>help</Text> }
})
jest.mock('./StopAllCachingButton', () => ({ StopAllCachingButton: () => null }))

const LEFT_INSET = 24
const RIGHT_INSET = 36
const CLOSE_LABEL = 'Свернуть плеер'
const HELP_TEXT = 'help'
const RETIRED_PLATE_LABEL = 'следующая проповедь'

const renderOverlay = () =>
  render(
    <HeaderOverlay
      collapseOnPan={jest.fn()}
      collapseOnTap={jest.fn()}
      closePlaylistOnSwipe={jest.fn()}
      styles={createStyles(LightTheme)}
      insets={{ left: LEFT_INSET, right: RIGHT_INSET, top: 0 }}
    />,
  )

describe('<HeaderOverlay> lateral safe-area insets', () => {
  test('pushes the close button in from the left safe area', async () => {
    const { getByLabelText } = await renderOverlay()

    const closeButton = getByLabelText(CLOSE_LABEL)

    expect(StyleSheet.flatten(closeButton.props.style).left).toBe(LEFT_INSET + INDENTS.medium)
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
