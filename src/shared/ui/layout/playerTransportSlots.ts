import { type ViewStyle } from 'react-native'
import { PLAYER_SIZES } from '../theme/themed'

// The three columns of the fullscreen transport trio, as fixed-width slots.
// The actions row beneath the transport reuses these slots, so its buttons land
// on the exact same x-centres as prev / play / next: the column centre depends
// on the slot width, never on the glyph or touch-box size of the control inside.
export const PLAYER_TRANSPORT_SLOTS = {
  center: { margin: PLAYER_SIZES.fullscreenPlayMargin, size: PLAYER_SIZES.fullscreenPlaySize },
  side: { margin: PLAYER_SIZES.fullscreenSideMargin, size: PLAYER_SIZES.fullscreenControlSize },
} as const

type PlayerTransportSlotKind = keyof typeof PLAYER_TRANSPORT_SLOTS

// A control wider than its slot stays centred on the slot and simply overflows
// both sides, which keeps the column centre stable for larger action buttons.
export const playerTransportSlot = (
  kind: PlayerTransportSlotKind,
  margin: number = PLAYER_TRANSPORT_SLOTS[kind].margin,
): ViewStyle => ({
  alignItems: 'center',
  justifyContent: 'center',
  marginHorizontal: margin,
  width: PLAYER_TRANSPORT_SLOTS[kind].size,
})

export const playerTransportRow: ViewStyle = {
  alignItems: 'center',
  flexDirection: 'row',
  justifyContent: 'center',
}
