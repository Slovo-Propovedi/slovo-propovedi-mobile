import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { SEARCH_RESULT_HINTS } from 'shared/ui'
import { SearchListHintChip } from './SearchListHintChip'

const CHIP_HINT = 'по результатам'

const renderChip = async ({ isPlayerExpanded }: { isPlayerExpanded: boolean }) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, true)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  const model = createListFocusModel(2)
  model.enter(ctx)

  return renderWithProviders(
    <SearchListHintChip webVisible model={model} webHints={SEARCH_RESULT_HINTS} />,
    { ctx },
  )
}

describe('<SearchListHintChip>', () => {
  test('shows the search hints while the page is shown', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText(CHIP_HINT)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('hides while the fullscreen player covers the page and returns on collapse', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { ctx } = await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText(CHIP_HINT)).toBeTruthy()

      await act(async () => {
        isPlayerExpandedAtom(ctx, true)
      })

      expect(screen.queryByText(CHIP_HINT)).toBeNull()

      await act(async () => {
        isPlayerExpandedAtom(ctx, false)
      })

      expect(screen.getByText(CHIP_HINT)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })
})
