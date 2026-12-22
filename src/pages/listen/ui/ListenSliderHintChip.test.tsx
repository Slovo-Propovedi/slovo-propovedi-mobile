import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { LISTEN_SLIDER_HINTS } from 'shared/ui'
import { ListenSliderHintChip } from './ListenSliderHintChip'

const renderChip = async ({ isPlayerExpanded }: { isPlayerExpanded: boolean }) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, true)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  const model = createListFocusModel(2)
  model.enter(ctx)

  return renderWithProviders(
    <ListenSliderHintChip webVisible model={model} webHints={LISTEN_SLIDER_HINTS} />,
    { ctx },
  )
}

describe('<ListenSliderHintChip>', () => {
  test('shows the slider hints while the page is shown', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText('между слайдерами')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('hides while the fullscreen player covers the page and returns on collapse', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { ctx } = await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText('между слайдерами')).toBeTruthy()

      await act(async () => {
        isPlayerExpandedAtom(ctx, true)
      })

      expect(screen.queryByText('между слайдерами')).toBeNull()

      await act(async () => {
        isPlayerExpandedAtom(ctx, false)
      })

      expect(screen.getByText('между слайдерами')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })
})
