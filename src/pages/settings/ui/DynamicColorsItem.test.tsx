import { createCtx } from '@reatom/framework'
import { Platform } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { DynamicColorsItem } from './DynamicColorsItem'

const TITLE = 'Динамические цвета'

const renderItem = async () => renderWithProviders(<DynamicColorsItem />, { ctx: createCtx() })

describe('<DynamicColorsItem>', () => {
  test('keeps the checkbox a decorative, unfocusable indicator on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { getByRole, getByText } = await renderItem()

      expect(getByText(TITLE)).toBeTruthy()
      const checkbox = getByRole('checkbox')
      expect(checkbox).toHaveProp('focusable', false)
      expect(checkbox).toHaveProp('pointerEvents', 'none')
      expect(checkbox).toHaveProp('inert', true)
      expect(getByRole('button', { name: new RegExp(TITLE) })).toHaveProp(
        'accessibilityState',
        expect.objectContaining({ checked: false }),
      )
    } finally {
      restorePlatform.restore()
    }
  })
})
