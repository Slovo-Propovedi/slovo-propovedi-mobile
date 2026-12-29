import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { renderWithProviders } from 'shared/mocks'
import { LISTEN_SLIDER_HINTS } from 'shared/ui'
import { PlaylistSliderHintChip } from './PlaylistSliderHintChip'

const BETWEEN_SLIDERS = 'между слайдерами'

const renderChip = async ({
  isPlayerExpanded = false,
  webVisible = true,
}: {
  isPlayerExpanded?: boolean
  webVisible?: boolean
} = {}) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, true)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  const model = createListFocusModel(2)

  return renderWithProviders(
    <PlaylistSliderHintChip model={model} webVisible={webVisible} webHints={LISTEN_SLIDER_HINTS} />,
    { ctx },
  )
}

describe('<PlaylistSliderHintChip>', () => {
  test('shows the slider hints while the slider region is focused on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip()

      expect(screen.getByText(BETWEEN_SLIDERS)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('stays hidden off web and while unfocused', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderChip({ webVisible: false })
      expect(screen.queryByText(BETWEEN_SLIDERS)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
    const restoreAndroid = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderChip()
      expect(screen.queryByText(BETWEEN_SLIDERS)).toBeNull()
    } finally {
      restoreAndroid.restore()
    }
  })

  test('hides while the fullscreen player covers the page and returns on collapse', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { ctx } = await renderChip()

      expect(screen.getByText(BETWEEN_SLIDERS)).toBeTruthy()

      await act(async () => {
        isPlayerExpandedAtom(ctx, true)
      })

      expect(screen.queryByText(BETWEEN_SLIDERS)).toBeNull()

      await act(async () => {
        isPlayerExpandedAtom(ctx, false)
      })

      expect(screen.getByText(BETWEEN_SLIDERS)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })
})
