import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { PlaylistInlineHintChip } from './PlaylistInlineHintChip'

const renderChip = async ({ isShown }: { isShown: boolean }) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, true)
  showPlaylistAtom(ctx, isShown)
  const model = createListFocusModel(2)
  model.enter(ctx)

  return renderWithProviders(<PlaylistInlineHintChip model={model} />, { ctx })
}

describe('<PlaylistInlineHintChip>', () => {
  test('renders the queue hints while the playlist is shown and entered', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isShown: true })

      expect(screen.getByText('выход из списка')).toBeTruthy()
      expect(screen.getByText('по трекам')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('stays visible inside the open fullscreen player queue', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { ctx } = await renderChip({ isShown: true })

      await act(async () => {
        isPlayerExpandedAtom(ctx, true)
      })

      expect(screen.getByText('выход из списка')).toBeTruthy()
      expect(screen.getByText('по трекам')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('renders nothing while the playlist is hidden even when the model is still entered', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ isShown: false })

      expect(screen.queryByText('выход из списка')).toBeNull()
      expect(screen.queryByText('Tab')).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })
})
