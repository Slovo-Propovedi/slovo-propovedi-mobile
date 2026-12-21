import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { TrackListHintChip } from './TrackListHintChip'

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

  return renderWithProviders(<TrackListHintChip model={model} />, { ctx })
}

describe('<TrackListHintChip>', () => {
  test('shows the playlist track hints while the playlist page is shown', async () => {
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

  test('renders nothing while the fullscreen player hides the playlist page', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isPlayerExpanded: true })

      expect(screen.queryByText('Tab')).toBeNull()
      expect(screen.queryByText('по списку')).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })
})
