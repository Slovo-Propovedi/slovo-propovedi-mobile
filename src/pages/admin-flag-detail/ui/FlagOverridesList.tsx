import { useMemo } from 'react'
import { FlatList, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type APITypes } from 'shared/api'
import { withBottomInset } from 'shared/lib/utils/withBottomInset'
import { EmptyState, KeyboardInsetPadding } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { resolveEffectiveEnabled } from '../lib/overrideAction'
import { type FlagOverridesState } from '../lib/useFlagOverrides'
import { useFlagOverridesListFocus } from '../lib/useFlagOverridesListFocus'
import { type OverrideUsersState } from '../lib/useOverrideUsers'
import { FlagDetailHeader } from './FlagDetailHeader'
import { OverrideSkeletonList } from './OverrideSkeletonList'
import { OverrideUserRow } from './OverrideUserRow'
import { styles } from './styles'

const EMPTY_MESSAGE = 'Пользователей пока нет'
const NOT_FOUND_MESSAGE = 'Ничего не найдено'
const LOAD_USERS_ERROR = 'Не удалось загрузить пользователей'
const LOAD_MORE_FAILED_LABEL = 'Повторить загрузку'

// Тело детали фича-флага: карточка флага, существующие исключения, поиск
// пользователей и список строк с тумблером эффективного состояния.
export const FlagOverridesList = ({
  flag,
  onApplyOverride,
  overridesState,
  usersState,
}: {
  flag: APITypes.FeatureFlag
  onApplyOverride: (userId: string, desiredEnabled: boolean) => void
  overridesState: FlagOverridesState
  usersState: OverrideUsersState
}) => {
  const { currentTheme } = useTheme()
  const insets = useSafeAreaInsets()
  const {
    isError,
    isLoading,
    isLoadingMore,
    loadMore,
    loadMoreFailed,
    onSearchChange,
    search,
    userById,
    users,
  } = usersState

  const overrideValueByUserId = useMemo(
    () => new Map(overridesState.overrides.map(item => [item.userId, item.value])),
    [overridesState.overrides],
  )
  const listData = isLoading ? [] : users
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listRef } =
    useFlagOverridesListFocus(listData.length)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)

  const emptyMessage = search.trim() !== '' ? NOT_FOUND_MESSAGE : EMPTY_MESSAGE

  return (
    <View {...containerProps} style={styles.listWrapper}>
      <FormFieldScrollProvider value={scrollFieldIntoView}>
        <FlatList
          ref={listRef}
          {...listProps}
          data={listData}
          onEndReachedThreshold={0.5}
          keyboardDismissMode='on-drag'
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps='handled'
          onEndReached={() => void loadMore()}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          contentContainerStyle={withBottomInset(styles.content, insets.bottom)}
          ListHeaderComponent={
            <FlagDetailHeader
              flag={flag}
              search={search}
              userById={userById}
              onSearchChange={onSearchChange}
              overridesState={overridesState}
            />
          }
          ListEmptyComponent={
            isLoading ? (
              <OverrideSkeletonList />
            ) : isError ? (
              <Text style={[styles.error, { color: currentTheme.textMuted }]}>
                {LOAD_USERS_ERROR}
              </Text>
            ) : (
              <EmptyState message={emptyMessage} />
            )
          }
          renderItem={({ index, item }) => {
            const overrideValue = overrideValueByUserId.get(item.id) ?? null

            return (
              <OverrideUserRow
                item={item}
                listFocus={getRowFocus(index)}
                hasOverride={overrideValue !== null}
                onToggle={desiredEnabled => onApplyOverride(item.id, desiredEnabled)}
                effectiveEnabled={resolveEffectiveEnabled(overrideValue, flag.enabled)}
              />
            )
          }}
          ListFooterComponent={
            <>
              {isLoadingMore ? (
                <OverrideUserRow.Skeleton />
              ) : loadMoreFailed ? (
                <TouchableItem
                  onPress={() => void loadMore()}
                  style={[styles.retry, { backgroundColor: currentTheme.surface }]}
                >
                  <Text style={[styles.retryText, { color: currentTheme.primary }]}>
                    {LOAD_MORE_FAILED_LABEL}
                  </Text>
                </TouchableItem>
              ) : null}
              <KeyboardInsetPadding />
            </>
          }
        />
      </FormFieldScrollProvider>
    </View>
  )
}
