import { PLAYER_SIZES } from 'shared/ui/theme'
import { PlayerControlsSize } from './PlayerControls.types'

type PlayerControlsVariant = 'default' | 'fullscreen'

interface UsePlayerControlSizesParams {
  size?: PlayerControlsSize
  variant?: PlayerControlsVariant
}

interface UsePlayerControlSizesResult {
  buttonSize: number
  isFullscreen: boolean
  playButtonSize: number
}

/**
 * Определяет размеры кнопок управления плеером
 * на основе варианта отображения и базового размера.
 * @param root0 - Параметры размеров.
 * @param root0.size - Базовый размер кнопок.
 * @param root0.variant - Вариант отображения.
 */
export const usePlayerControlSizes = ({
  size = PlayerControlsSize.Large,
  variant = 'default',
}: UsePlayerControlSizesParams): UsePlayerControlSizesResult => {
  const isFullscreen = variant === 'fullscreen'

  const buttonSize = isFullscreen ? PLAYER_SIZES.fullscreenControlSize : size
  const playButtonSize = isFullscreen ? PLAYER_SIZES.fullscreenPlaySize : buttonSize * 2

  return {
    buttonSize,
    isFullscreen,
    playButtonSize,
  }
}
