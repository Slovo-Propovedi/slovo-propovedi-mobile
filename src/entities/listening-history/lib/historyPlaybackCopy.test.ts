import {
  HISTORY_PLAYBACK_ERROR_MESSAGE,
  HISTORY_PLAYBACK_ORIGIN_LABEL,
} from './historyPlaybackCopy'

describe('history playback copy', () => {
  test('pins the shared labels consumed by the history screen and player history page', () => {
    expect(HISTORY_PLAYBACK_ERROR_MESSAGE).toBe('Не удалось воспроизвести проповедь из истории')
    expect(HISTORY_PLAYBACK_ORIGIN_LABEL).toBe('Плейлист, в котором было прослушано')
  })
})
