import { useAtom } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { authUserAtom } from 'entities/auth'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  createRefreshControl,
  PullToRefresh,
  RefreshButton,
  WideTopActions,
} from 'shared/ui'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useIsWideLayout, useOrientationInsets, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { useAdminStats } from '../lib/useAdminStats'
import { AdminHomeHeader } from './AdminHomeHeader'
import { AdminMoreActions } from './AdminMoreActions'
import { AdminQuickActions } from './AdminQuickActions'
import { AdminStatCard } from './AdminStatCard'
import { styles } from './styles'

export const AdminHomeScreen = () => {
  const isWide = useIsWideLayout()
  const insets = useOrientationInsets()
  const { bottomBarHeight, topChromeScrollInset } = useScreenChromePadding()
  const router = useRouter()
  const [user] = useAtom(authUserAtom)
  const { currentTheme } = useTheme()
  const stats = useAdminStats()

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.adminHome}>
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
          <PullToRefresh onRefresh={stats.reload} refreshing={stats.isRefreshing}>
            <ScrollView
              contentContainerStyle={[
                styles.content,
                { paddingBottom: bottomBarHeight + INDENTS.low, paddingTop: topChromeScrollInset },
              ]}
              refreshControl={createRefreshControl(
                stats.isRefreshing,
                stats.reload,
                currentTheme.primary,
                topChromeScrollInset,
              )}
            >
              <AdminHomeHeader user={user} showActions={!isWide} />

              <View style={styles.cards}>
                <AdminStatCard
                  title='Разделы'
                  icon='grid-outline'
                  count={stats.sections}
                  isLoading={stats.isLoading}
                  onPress={() => {
                    router.push('/admin/sections')
                  }}
                />
                <AdminStatCard
                  title='Плейлисты'
                  icon='list-outline'
                  count={stats.playlists}
                  isLoading={stats.isLoading}
                  onPress={() => {
                    router.push('/admin/playlists')
                  }}
                />
                <AdminStatCard
                  title='Проповеди'
                  icon='mic-outline'
                  count={stats.sermons}
                  isLoading={stats.isLoading}
                  onPress={() => {
                    router.push('/admin/sermons')
                  }}
                />
              </View>

              <AdminQuickActions />
              <AdminMoreActions user={user} />
            </ScrollView>
            <WideTopActions>
              <RefreshButton />
            </WideTopActions>
          </PullToRefresh>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
