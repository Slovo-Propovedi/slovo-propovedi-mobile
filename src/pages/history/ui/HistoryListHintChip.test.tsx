import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { HistoryListHintChip } from './HistoryListHintChip'

const BACK_HINT = 'к кнопке назад'

const renderChip = async ({
  isEntered = true,
  isKeyboardFocus = true,
  isPlayerExpanded = false,
}: {
  isEntered?: boolean
  isKeyboardFocus?: boolean
  isPlayerExpanded?: boolean
} = {}) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, isKeyboardFocus)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  const model = createListFocusModel(2)
  if (isEntered) model.enter(ctx)

  return renderWithProviders(<HistoryListHintChip model={model} />, { ctx })
}

describe('<HistoryListHintChip>', () => {
  test('shows the back-button and list hints while the list region is entered on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip()

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText(BACK_HINT)).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('stays hidden while keyboard modality is disarmed', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isKeyboardFocus: false })

      expect(screen.queryByText(BACK_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('stays hidden when focus is outside the list region', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isEntered: false })

      expect(screen.queryByText(BACK_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('renders nothing while the fullscreen player hides the page', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isPlayerExpanded: true })

      expect(screen.queryByText(BACK_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })
})
