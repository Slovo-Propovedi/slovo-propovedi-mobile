import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTourScrollable } from 'features/onboarding'
import { useSermonLink } from 'features/sermon-link'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { authStatusAtom, authUserAtom, canAccessAdmin, restoreSession } from 'entities/auth'
import { useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  createRefreshControl,
  ListFocusContainer,
  PullToRefresh,
  SliderDpadGateContext,
  webScrollHostProps,
  WideTopActions,
} from 'shared/ui'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useBarCollapseOnScroll, useIsWideLayout, useScreenChromePadding } from 'shared/ui/layout'
import { SplashInsetsGate } from 'shared/ui/splash-screen'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { useListenSectionsDpadGate } from '../lib/useListenSectionsDpadGate'
import { useListenSliderRegion } from '../lib/useListenSliderRegion'
import { usePullToRefresh } from '../lib/usePullToRefresh'
import { DynamicSectionsSlider } from './DynamicSectionsSlider'
import { createPageScrollStyle, styles } from './ListenScreen.styles'
import { ListenSliderHintChip } from './ListenSliderHintChip'
import { ListenTopActions } from './ListenTopActions'
import { ListenTopRow } from './ListenTopRow'
import { MyPlaylistsSlider } from './MyPlaylistsSlider'

const BOTTOM_CHROME_SPACE_TEST_ID = 'bottom-chrome-space'
// Explicit D-pad render-order index of the trailing My playlists slider: any
// real section index is smaller, so adjacency resolves after the last section.
const MY_PLAYLISTS_SLIDER_INDEX = Number.MAX_SAFE_INTEGER

export const ListenScreen = () => {
  const { currentTheme } = useTheme()
  useIsBarCollapseSuspended()
  const isWide = useIsWideLayout()
  const { bottomChromeSpaceStyle, topChromeHeight, topChromeScrollInset } = useScreenChromePadding()
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll()
  const [authStatus] = useAtom(authStatusAtom)
  const [authUser] = useAtom(authUserAtom)
  const restore = useAction(restoreSession)
  const { isRefreshing, refresh } = usePullToRefresh()
  const tourScrollableRef = useTourScrollable()
  const scrollThumbRef = useThemedScrollThumbRef(tourScrollableRef)
  const { dialog, picker } = useSermonLink()
  const sectionsDpad = useListenSectionsDpadGate()
  const { hints: sliderHints, isRegionFocused: isSliderRegionFocused } = useListenSliderRegion()
  const sectionsScrollEnabled = useListScrollEnabled(sectionsDpad.model)

  useEffect(() => {
    if (authStatus !== 'idle') return

    void restore()
  }, [authStatus, restore])

  const topActions = {
    onRefresh: refresh,
    refreshing: isRefreshing,
    showAdminButton: authStatus === 'authenticated' && canAccessAdmin(authUser),
  }

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <SplashInsetsGate />
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.listen}>
        <View
          testID='listen-screen'
          style={[styles.container, { backgroundColor: currentTheme.background }]}
        >
          <PullToRefresh onRefresh={refresh} refreshing={isRefreshing}>
            {/* Top-right actions lead the DOM order: the web Tab cycle orders
                content → pill → back → tabbar → cluster (wide) or
                content → pill → tabbar → back + cluster (compact). */}
            <WideTopActions>
              <ListenTopActions {...topActions} />
            </WideTopActions>
            <Animated.ScrollView
              {...webScrollHostProps(createPageScrollStyle(currentTheme.background))}
              onScroll={onScroll}
              ref={scrollThumbRef}
              scrollEventThrottle={16}
              keyboardDismissMode='on-drag'
              keyboardShouldPersistTaps='handled'
              scrollEnabled={sectionsScrollEnabled}
              onContentSizeChange={onContentSizeChange}
              contentContainerStyle={[{ paddingTop: topChromeScrollInset }]}
              refreshControl={createRefreshControl(
                isRefreshing,
                refresh,
                currentTheme.primary,
                topChromeScrollInset,
              )}
            >
              {!isWide && <ListenTopRow {...topActions} />}
              <ListFocusContainer bindings={sectionsDpad.bindings}>
                <SliderDpadGateContext.Provider
                  value={{ chain: sectionsDpad.chain, isEntered: sectionsDpad.isEntered }}
                >
                  <DynamicSectionsSlider onboardingTargetId='listen.sections' />
                  <MyPlaylistsSlider
                    onboardingTargetId='listen.my-playlists'
                    dpadSliderIndex={MY_PLAYLISTS_SLIDER_INDEX}
                    titleOnboardingTargetId='listen.my-playlists-title'
                  />
                </SliderDpadGateContext.Provider>
                <ListenSliderHintChip
                  webHints={sliderHints}
                  model={sectionsDpad.model}
                  webVisible={isSliderRegionFocused}
                  topInset={topChromeHeight + INDENTS.low}
                />
              </ListFocusContainer>
              <Animated.View style={bottomChromeSpaceStyle} testID={BOTTOM_CHROME_SPACE_TEST_ID} />
            </Animated.ScrollView>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
      {dialog}
      {picker}
    </InsetSyncView>
  )
}
