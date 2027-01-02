import { screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { LightTheme } from '../theme/constants'
import { MenuDropdownContent } from './MenuDropdownContent'
import { MenuMorphContext } from './menuMorphContext'

const ITEM_TEXT = 'Пункт'

const renderContent = (morphSettled: boolean) =>
  renderWithProviders(
    <MenuMorphContext.Provider value={morphSettled}>
      <MenuDropdownContent
        onClose={jest.fn()}
        currentTheme={LightTheme}
        items={[{ onPress: jest.fn(), text: ITEM_TEXT }]}
      />
    </MenuMorphContext.Provider>,
  )

const scrollIndicator = () =>
  screen.root?.queryAll(node => node.type === 'RCTScrollView')[0]?.props
    .showsVerticalScrollIndicator

describe('<MenuDropdownContent>', () => {
  test('hides the scrollbar while the menu surface is still morphing', async () => {
    await renderContent(false)

    expect(scrollIndicator()).toBe(false)
  })

  test('shows the scrollbar once the menu surface is fully deployed', async () => {
    await renderContent(true)

    expect(scrollIndicator()).toBe(true)
  })
})
