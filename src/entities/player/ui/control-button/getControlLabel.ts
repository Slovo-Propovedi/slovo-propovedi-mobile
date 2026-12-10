import { match } from 'ts-pattern'
import { PlayerControlButtonType } from './control-button.types'

/**
 * Accessible name of a player control button.
 * @param type - Control button kind.
 * @returns Localized accessibility label.
 */
export const getControlLabel = (type: PlayerControlButtonType): string =>
  match(type)
    .with(PlayerControlButtonType.Next, () => 'Следующая проповедь')
    .with(PlayerControlButtonType.Pause, () => 'Пауза')
    .with(PlayerControlButtonType.Play, () => 'Воспроизвести')
    .with(PlayerControlButtonType.Prev, () => 'Предыдущая проповедь')
    .exhaustive()
