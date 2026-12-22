import { type ReactElement } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { FavoriteSermonButton } from './FavoriteSermonButton'
import { type TracksListItemVariant } from './types'

/**
 * Heart for the default row variant; `undefined` when the row carries no sermon
 * or when the playlist variant moves the toggle into its menu.
 * @param sermon - Sermon snapshot of the row, if any.
 * @param variant - Row look driving heart visibility.
 * @param style - External button style (e.g. Row spacing).
 * @param listFocus - Row focus gate; its second member stop is the heart stop.
 * @returns The heart button element or `undefined`.
 */
export const getRowFavoriteButton = (
  sermon: SermonShape | undefined,
  variant: TracksListItemVariant,
  style?: StyleProp<ViewStyle>,
  listFocus?: ListFocusGate,
): ReactElement | undefined =>
  sermon === undefined || variant === 'playlist' ? undefined : (
    <FavoriteSermonButton style={style} sermon={sermon} focus={listFocus?.memberStops?.[1]} />
  )
