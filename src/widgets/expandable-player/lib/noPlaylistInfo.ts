import { showInfo } from 'shared/model/info-dialog'

export const NO_PLAYLIST_TITLE = 'Плейлист не выбран'
export const NO_PLAYLIST_MESSAGE = 'Эта проповедь воспроизводится без плейлиста'

/** Объясняет, почему очередь/плейлист недоступны для одиночной проповеди. */
export const showNoPlaylistInfo = () => showInfo(NO_PLAYLIST_MESSAGE, NO_PLAYLIST_TITLE)
