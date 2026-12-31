import { useAction, useAtom } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { Platform, ScrollView, Text, View, type ViewInstance } from 'react-native'
import { HelpHeaderButton, OnboardingTarget, useTourScrollable } from 'features/onboarding'
import { authStatusAtom, authUserAtom, canAccessAdmin, restoreSession } from 'entities/auth'
import { APP_NAME, APP_VERSION } from 'shared/config'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import {
  BLUR_TARGET_ROUTES,
  BlurBackdrop,
  ListFocusContainer,
  ScreenTitleRow,
  webScrollHostProps,
  WideTopActions,
} from 'shared/ui'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useIsWideLayout, useScreenChromePadding } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { useMoreMenuFocus } from '../lib/useMoreMenuFocus'
import { AdminPanelButton } from './AdminPanelButton'
import { MoreMenuHintChip } from './MoreMenuHintChip'
import { MoreMenuSettingsItem } from './MoreMenuSettingsItem'
import { styles } from './styles'

const MENU_ITEM_COUNT = 5

export const MoreScreen = () => {
  const isWide = useIsWideLayout()
  const { topChromeScrollInset } = useScreenChromePadding()
  const router = useRouter()
  const { currentTheme } = useTheme()
  const restore = useAction(restoreSession)
  const [status] = useAtom(authStatusAtom)
  const [user] = useAtom(authUserAtom)
  const tourScrollableRef = useTourScrollable()
  const scrollThumbRef = useThemedScrollThumbRef(tourScrollableRef)
  const { containerProps, getRowFocus, listFocusModel } = useMoreMenuFocus(MENU_ITEM_COUNT)
  const registerPageAction = useFocusTargetRegistration('pageAction')
  const pageActionRef = useCallback(
    (node: null | ViewInstance) => registerPageAction(Platform.OS === 'web' ? node : null),
    [registerPageAction],
  )

  useEffect(() => {
    if (status !== 'idle') return

    void restore()
  }, [status, restore])

  const canOpenAdminPanel = status === 'authenticated' && canAccessAdmin(user)

  return (
    <InsetSyncView edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}>
      <BlurBackdrop routeKey={BLUR_TARGET_ROUTES.more}>
        <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
          <View style={styles.body}>
            <ScrollView
              {...webScrollHostProps()}
              ref={scrollThumbRef}
              contentContainerStyle={{ paddingTop: topChromeScrollInset }}
            >
              {/* Wide drops the row: the island inset is the gap, actions float above. */}
              {!isWide && (
                <ScreenTitleRow title='Ещё'>
                  {canOpenAdminPanel && <AdminPanelButton buttonRef={pageActionRef} />}
                  <HelpHeaderButton />
                </ScreenTitleRow>
              )}
              <View style={styles.headerTexts}>
                <Text style={[styles.appName, { color: currentTheme.text }]}>{APP_NAME}</Text>
                <Text style={styles.appVersion}>v{APP_VERSION}</Text>
              </View>
              <Text style={[styles.appDescription, { color: currentTheme.textMuted }]}>
                Приложение для прослушивания и чтения проповедей
              </Text>

              <ListFocusContainer style={styles.menu} bindings={containerProps}>
                <OnboardingTarget id='more.menu'>
                  <MoreMenuSettingsItem
                    title='Офлайн'
                    listFocus={getRowFocus(0)}
                    icon='cloud-offline-outline'
                    onboardingTargetId='more.offline-item'
                    onPress={() => router.push('/offline')}
                  />
                  <MoreMenuSettingsItem
                    icon='time-outline'
                    listFocus={getRowFocus(1)}
                    title='История прослушивания'
                    onboardingTargetId='more.history-item'
                    onPress={() => router.push('/history')}
                  />
                  <MoreMenuSettingsItem
                    title='Настройки'
                    icon='settings-outline'
                    listFocus={getRowFocus(2)}
                    onboardingTargetId='more.settings-item'
                    onPress={() => router.push('/settings')}
                  />
                  <MoreMenuSettingsItem
                    title='О приложении'
                    listFocus={getRowFocus(3)}
                    icon='information-circle-outline'
                    onPress={() => router.push('/about')}
                  />
                  <MoreMenuSettingsItem
                    listFocus={getRowFocus(4)}
                    icon='share-social-outline'
                    title='Поделиться приложением'
                    onboardingTargetId='more.share-item'
                    onPress={() => router.push('/share')}
                  />
                </OnboardingTarget>
                <MoreMenuHintChip model={listFocusModel} />
              </ListFocusContainer>
            </ScrollView>
            <WideTopActions>
              {canOpenAdminPanel && <AdminPanelButton buttonRef={pageActionRef} />}
              <HelpHeaderButton />
            </WideTopActions>
          </View>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}
