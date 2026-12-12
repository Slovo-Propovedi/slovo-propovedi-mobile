import { StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH, playerTransportRow } from 'shared/ui/layout'
import {
  COLORS,
  FONT_SIZES,
  INDENTS,
  PLAYER_ICON_ALPHA,
  PLAYER_SIZES,
  withAlpha,
} from 'shared/ui/theme'
import { PLAYLIST_TOGGLE_SIZE } from './playlistToggleStyles'

// Base offsets of the edge controls. The applied safe-area inset is added on
// top of these at render time, so the controls keep their visual rhythm while
// moving clear of the landscape cutout/navigation bar.
export const CLOSE_BUTTON_LEFT_OFFSET = INDENTS.medium
export const HELP_BUTTON_RIGHT_OFFSET = INDENTS.medium
export const STOP_ALL_BUTTON_RIGHT_OFFSET = INDENTS.medium + 48 + INDENTS.low

// The three top-corner controls (close, help, stop-all) share one vertical
// anchor, so the stop-all square never drifts from its neighbours.
export const headerControlTop = (topInset: number): number => topInset + INDENTS.low

// Vertical breathing room between the transport trio and the actions row: a
// noticeably wider gap than the old INDENTS.low (8), so the two rows read apart.
export const PLAYER_ROWS_GAP = INDENTS.medium + INDENTS.lowest

export const expandedControlsStyles = StyleSheet.create({
  closeButton: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    left: CLOSE_BUTTON_LEFT_OFFSET,
    position: 'absolute',
    width: 48,
    zIndex: 300,
  },

  closeIcon: {
    color: '#fff',
    fontSize: FONT_SIZES.xxl * 0.8,
  },

  controlIcon: {
    color: withAlpha(COLORS.white, PLAYER_ICON_ALPHA),
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
  },

  // Одиночная проповедь без плейлиста: кнопка остаётся нажимаемой (объясняет
  // себя диалогом), но иконка честно приглушена. Полупрозрачность обязательна:
  // COLOR.disabled почти неотличим от белого на тёмном фоне плеера.
  controlIconDisabled: {
    color: COLORS.disabled,
    opacity: 0.4,
  },

  controlsArea: {
    // Desktop-web: playback controls stay in a centered column.
    alignSelf: 'center',
    maxWidth: APP_MAX_CONTENT_WIDTH,
    position: 'relative',
    width: '100%',
  },

  controlsRow: {
    // Built from the shared transport-row helper, not a hand-copied twin: the
    // actions row uses the same object, so the two rows can never drift apart.
    ...playerTransportRow,
    marginBottom: PLAYER_ROWS_GAP,
  },

  helpButton: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    position: 'absolute',
    right: HELP_BUTTON_RIGHT_OFFSET,
    width: 48,
    zIndex: 300,
  },

  menuButton: {
    padding: INDENTS.low,
  },

  menuContainer: {
    alignItems: 'center',
    // Якорь оборачивает только ⋮: right-край совпадает с кнопкой, поэтому
    // menuWrapper right: 0 даёт точное выравнивание, а поповер открывается
    // ВВЕРХ (bottom: '100%') от ряда действий.
    flexDirection: 'row',
    position: 'relative',
  },

  menuIcon: {
    // Same translucent player white as the neighboring fullscreen controls;
    // the trigger must not read as disabled against the dark player backdrop.
    color: withAlpha(COLORS.white, PLAYER_ICON_ALPHA),
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
  },

  sideControl: {
    alignItems: 'center',
    padding: INDENTS.low,
    width: PLAYLIST_TOGGLE_SIZE,
  },

  stopAllButton: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    position: 'absolute',
    // Left of the always-on help button (right: HELP_BUTTON_RIGHT_OFFSET, width
    // 48) so the two 48×48 controls coexist while a caching run is active.
    right: STOP_ALL_BUTTON_RIGHT_OFFSET,
    width: 48,
    zIndex: 300,
  },

  stopAllIcon: {
    color: '#fff',
    fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize,
  },
})
