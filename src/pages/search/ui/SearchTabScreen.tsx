import { useAtom } from '@reatom/npm-react'
import { usePathname } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'
import { Platform, View } from 'react-native'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { useTourActionRegistrar } from 'features/onboarding'
import {
  isSearchFieldFocusedAtom,
  useSearchUrlSync,
  useSermonPlayback,
} from 'features/sermon-search'
import { type SermonData } from 'entities/sermon'
import { BLUR_TARGET_ROUTES, BlurBackdrop } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import {
  setKeyboardLiftSuppressed,
  useIsWideLayout,
  useOrientationInsets,
  useScreenChromePadding,
} from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { useClearSearchOnLeave } from '../lib/useClearSearchOnLeave'
import { useSearchNavigation } from '../lib/useSearchNavigation'
import { useSearchTourActions } from '../lib/useSearchTourActions'
import { searchSessionNonceAtom } from '../model/searchSession'
import { SearchScreen } from './SearchScreen'
import { wrapSearchPicker } from './searchTargets'

const CLOSE_SERMON_PICKER_ACTION_ID = 'close-sermon-playlist-picker'

/**
 * The search route root. It syncs the router pathname into the search-session
 * state (`useClearSearchOnLeave`): the `/search` route reveals the field pill,
 * leaving it resets the session in one transaction. The `key` remounts
 * SearchScreen after every reset, so scope, group and loaded pages come back
 * exactly as on a first visit.
 */
export const SearchTabScreen = () => {
  const insets = useOrientationInsets()
  const { topChromeHeight } = useScreenChromePadding()
  // The resolved top edge: the field pill needs the higher of the safe area and
  // the wide island band, so the top stays a layout padding. The lateral edges
  // belong to the wrapper (INSET_SYNC_LATERAL_EDGES), which pads them at rest
  // and places the single content container for the first frames after a
  // rotation.
  const topPadding = Math.max(insets.top, topChromeHeight)
  const { currentTheme } = useTheme()
  const pathname = usePathname()
  const isWide = useIsWideLayout()
  const [isSearchFieldFocused] = useAtom(isSearchFieldFocusedAtom)
  useClearSearchOnLeave(pathname)
  // The compact search route hosts a typing surface: its islands must stay
  // UNDER the keyboard. Native suppresses for the whole route; on mobile web
  // only while the field is focused (keyboard guaranteed up), so a blurred
  // field keeps the visual-viewport lift that compensates the Safari toolbar
  // band.
  useEffect(() => {
    const isCompactSearchRoute = pathname === '/search' && !isWide
    const isSuppressionActive = Platform.OS !== 'web' || isSearchFieldFocused
    setKeyboardLiftSuppressed(isCompactSearchRoute && isSuppressionActive)

    return () => setKeyboardLiftSuppressed(false)
  }, [isSearchFieldFocused, isWide, pathname])
  useSearchUrlSync()
  const [sessionNonce] = useAtom(searchSessionNonceAtom)
  const { navigateToPlaylist, navigateToPreacher } = useSearchNavigation()
  const { modal, openAddToPlaylist } = useAddToPlaylistModal()
  const {
    closePicker,
    modal: sermonPlaybackModal,
    onSermonPress,
  } = useSermonPlayback({
    pickerWrapper: wrapSearchPicker,
  })
  const firstSermonRef = useRef<SermonData | undefined>(undefined)
  const handleFirstSermonChange = useCallback((sermon: SermonData | undefined) => {
    firstSermonRef.current = sermon
  }, [])
  const getFirstSermon = useCallback(() => firstSermonRef.current, [])
  useSearchTourActions({ getFirstSermon, onPressFirstSermon: onSermonPress })
  useTourActionRegistrar(CLOSE_SERMON_PICKER_ACTION_ID, closePicker)

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.search}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: currentTheme.background,
              paddingTop: topPadding,
            },
          ]}
        >
          <SearchScreen
            key={sessionNonce}
            onSermonPress={onSermonPress}
            onAddToPlaylist={openAddToPlaylist}
            onPlaylistPress={navigateToPlaylist}
            onPreacherPress={navigateToPreacher}
            onFirstSermonChange={handleFirstSermonChange}
          />
        </View>
        {modal}
        {sermonPlaybackModal}
      </BlurBackdrop>
    </InsetSyncView>
  )
}

const styles = {
  container: {
    flex: 1,
  },
}
