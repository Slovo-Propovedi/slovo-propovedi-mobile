import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTourScrollable } from 'features/onboarding'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { authStatusAtom, authUserAtom, canAccessAdmin, restoreSession } from 'entities/auth'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  createRefreshControl,
  PullToRefresh,
  WideTopActions,
} from 'shared/ui'
import { InsetSyncView } from 'shared/ui/inset-sync'
import {
  useBarCollapseOnScroll,
  useIsWideLayout,
  useOrientationInsets,
  useScreenChromePadding,
} from 'shared/ui/layout'
import { SplashInsetsGate } from 'shared/ui/splash-screen'
import { useTheme } from 'shared/ui/theme'
import { usePullToRefresh } from '../lib/usePullToRefresh'
import { DynamicSectionsSlider } from './DynamicSectionsSlider'
import { styles } from './ListenScreen.styles'
import { ListenTopActions } from './ListenTopActions'
import { ListenTopRow } from './ListenTopRow'
import { MyPlaylistsSlider } from './MyPlaylistsSlider'

const BOTTOM_CHROME_SPACE_TEST_ID = 'bottom-chrome-space'

// Stage-1 inset-sync prototype: flip to true to capture the native per-dispatch
// WindowInsets sequence with `adb logcat -s INSETSYNC`. Off by default.
const INSET_SYNC_DEBUG_LOGGING = false

export const ListenScreen = () => {
  const { currentTheme } = useTheme()
  const insets = useOrientationInsets()
  const isBarCollapseSuspended = useIsBarCollapseSuspended()
  const isWide = useIsWideLayout()
  const { bottomChromeSpaceStyle, topChromeScrollInset } = useScreenChromePadding()
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll({
    isSuspended: isBarCollapseSuspended,
  })
  const [authStatus] = useAtom(authStatusAtom)
  const [authUser] = useAtom(authUserAtom)
  const restore = useAction(restoreSession)
  const { isRefreshing, refresh } = usePullToRefresh()
  const tourScrollableRef = useTourScrollable()

  useEffect(() => {
    if (authStatus !== 'idle') return

    void restore()
  }, [authStatus, restore])

  const canOpenAdminPanel = authStatus === 'authenticated' && canAccessAdmin(authUser)

  return (
    <InsetSyncView debugLogging={INSET_SYNC_DEBUG_LOGGING}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.listen}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: currentTheme.background,
              paddingLeft: insets.left,
              paddingRight: insets.right,
              paddingTop: insets.top,
            },
          ]}
        >
          <SplashInsetsGate />
          <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
            <Animated.ScrollView
              onScroll={onScroll}
              ref={tourScrollableRef}
              scrollEventThrottle={16}
              keyboardDismissMode='on-drag'
              keyboardShouldPersistTaps='handled'
              onContentSizeChange={onContentSizeChange}
              contentContainerStyle={[{ paddingTop: topChromeScrollInset }]}
              style={[styles.scroll, { backgroundColor: currentTheme.background }]}
              refreshControl={createRefreshControl(
                isRefreshing,
                refresh,
                currentTheme.primary,
                topChromeScrollInset,
              )}
            >
              {!isWide && <ListenTopRow showAdminButton={canOpenAdminPanel} />}
              <DynamicSectionsSlider onboardingTargetId='listen.sections' />
              <MyPlaylistsSlider
                onboardingTargetId='listen.my-playlists'
                titleOnboardingTargetId='listen.my-playlists-title'
              />
              <Animated.View style={bottomChromeSpaceStyle} testID={BOTTOM_CHROME_SPACE_TEST_ID} />
            </Animated.ScrollView>
            <WideTopActions>
              <ListenTopActions showAdminButton={canOpenAdminPanel} />
            </WideTopActions>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
