import { useRef } from 'react'
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { orderSelectedFirst } from 'shared/lib/utils/orderSelectedFirst'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useFormFieldScroll } from 'shared/ui/form'
import { COLORS, useTheme } from 'shared/ui/theme'
import { mergeById } from '../lib/mergeById'
import { type SermonOption } from '../lib/sermonOption'
import { type SermonSearchState } from '../lib/useSermonSearch'
import { pickerStyles } from './pickerStyles'
import { SermonPickerFooter } from './SermonPickerFooter'
import { SermonPickerRow } from './SermonPickerRow'
import { styles } from './styles'

const LOAD_ERROR = 'Не удалось загрузить проповеди'
const NO_RESULTS = 'Ничего не найдено'
const LIST_TEST_ID = 'sermon-picker-list'

// Поисковый список проповедей с чекбоксами и обложками. `selectedIds` — источник
// истины; выбранные строки идут первыми и остаются видимыми, даже если не
// попали в загруженную страницу (`selectedSermons` — снапшот уже включённых).
// Список внутри скроллящейся формы и собственного скролла не имеет, поэтому
// дозагрузку по курсору запускает внешний скролл формы (`onNearEnd` в
// `PlaylistForm` -> `FormScrollView`), а не `onEndReached` этого FlatList.
export const SermonPicker = ({
  onSearchChange,
  onToggle,
  search,
  searchState,
  selectedIds,
  selectedSermons,
}: {
  onSearchChange: (value: string) => void
  onToggle: (id: string) => void
  search: string
  searchState: SermonSearchState
  selectedIds: string[]
  selectedSermons: SermonOption[]
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()
  const { isError, isLoading, isLoadingMore, loadMore, loadMoreFailed, sermons } = searchState
  const options = orderSelectedFirst(
    mergeById<SermonOption>(sermons, selectedSermons),
    selectedIds,
    item => item.id,
  )
  const listRef = useRef<FlatList<SermonOption>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: options.length,
    elementsPerRow: 1,
    enableSheetChain: true,
    listRef,
  })

  return (
    <View>
      {/* Поиск — это фильтр, а не поле формы: Enter здесь сознательно не отправляет. */}
      <TextInput
        value={search}
        onChangeText={onSearchChange}
        maxLength={INPUT_LIMITS.search}
        placeholder='Поиск по названию'
        accessibilityLabel='Поиск проповедей'
        onFocus={scrollFieldIntoView ?? undefined}
        placeholderTextColor={currentTheme.placeholder}
        style={[styles.input, { borderColor: currentTheme.textMuted, color: currentTheme.text }]}
      />
      <Text style={[styles.hint, { color: currentTheme.textMuted }]}>
        {`Выбрано: ${selectedIds.length}`}
      </Text>
      {isLoading ? (
        <View style={pickerStyles.state}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : isError ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{LOAD_ERROR}</Text>
      ) : search !== '' && options.length === 0 ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{NO_RESULTS}</Text>
      ) : (
        <View {...containerProps}>
          <FlatList
            ref={listRef}
            data={options}
            testID={LIST_TEST_ID}
            scrollEnabled={false}
            keyExtractor={sermon => sermon.id}
            keyboardShouldPersistTaps='handled'
            onScrollToIndexFailed={handleScrollToIndexFailed}
            ListFooterComponent={
              <SermonPickerFooter
                isLoadingMore={isLoadingMore}
                loadMoreFailed={loadMoreFailed}
                onRetry={() => void loadMore()}
              />
            }
            renderItem={({ index, item }) => (
              <SermonPickerRow
                sermon={item}
                listFocus={getRowFocus(index)}
                onToggle={() => onToggle(item.id)}
                isSelected={selectedIds.includes(item.id)}
              />
            )}
          />
        </View>
      )}
    </View>
  )
}
