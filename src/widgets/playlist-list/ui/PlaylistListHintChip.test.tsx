import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistListHintChip } from './PlaylistListHintChip'

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useScreenChromePadding: () => ({ bottomChromeHeight: 0, topChromeHeight: 0 }),
  }
})

const renderChip = async ({ isPlayerExpanded }: { isPlayerExpanded: boolean }) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, true)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  const model = createListFocusModel(2)
  model.enter(ctx)

  return renderWithProviders(<PlaylistListHintChip model={model} />, { ctx })
}

describe('<PlaylistListHintChip>', () => {
  test('shows the playlist-list hints while the page is shown', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('к плееру')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('hides while the fullscreen player covers the page and returns on collapse', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { ctx } = await renderChip({ isPlayerExpanded: false })

      expect(screen.getByText('по списку')).toBeTruthy()

      await act(async () => {
        isPlayerExpandedAtom(ctx, true)
      })

      expect(screen.queryByText('по списку')).toBeNull()
      expect(screen.queryByText('к плееру')).toBeNull()

      await act(async () => {
        isPlayerExpandedAtom(ctx, false)
      })

      expect(screen.getByText('по списку')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })
})
