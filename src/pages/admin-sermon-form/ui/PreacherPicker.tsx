import { useRef, useState } from 'react'
import { ActivityIndicator, Text, TextInput, View } from 'react-native'
import { type PreacherItem, usePreachers } from 'entities/preacher'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { orderSelectedFirst } from 'shared/lib/utils/orderSelectedFirst'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useFormFieldScroll } from 'shared/ui/form'
import { COLORS, useTheme } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { PreacherPickerRow } from './PreacherPickerRow'
import { pickerStyles } from './preacherPickerStyles'
import { SelectedPreacherRow } from './SelectedPreacherRow'

const LOAD_ERROR = 'Не удалось загрузить проповедников'
const NO_RESULTS = 'Ничего не найдено'
const LOAD_MORE = 'Показать ещё'

// Выбранные из предзаполнения могут не попасть в загруженную страницу каталога —
// без активного поиска добавляем их к списку, чтобы их отметка была видна рядом
// с остальными.
const mergeSelectedPreachers = (
  preachers: PreacherItem[],
  selected: PreacherItem[],
): PreacherItem[] => {
  const knownIds = new Set(preachers.map(preacher => preacher.id))

  return [...selected.filter(preacher => !knownIds.has(preacher.id)), ...preachers]
}

// Мультивыбор проповедников из каталога (`usePreachers`): выбранные идут
// первыми с чекбоксом; сверху — список выбранных с аватаркой, именем и снятием.
// `selected` — источник истины, переживает поиск.
export const PreacherPicker = ({
  onToggle,
  selected,
}: {
  onToggle: (preacher: PreacherItem) => void
  selected: PreacherItem[]
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()
  const [search, setSearch] = useState('')
  const { hasMore, isError, isLoading, loadMore, preachers } = usePreachers(search)
  const selectedIds = selected.map(preacher => preacher.id)
  const hasSearch = search.trim() !== ''
  const options = orderSelectedFirst(
    hasSearch ? preachers : mergeSelectedPreachers(preachers, selected),
    selectedIds,
    preacher => preacher.id,
  )
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: options.length,
    elementsPerRow: 1,
    enableSheetChain: true,
    listRef,
  })

  return (
    <View>
      {selected.length > 0 ? (
        <View style={pickerStyles.selectedList}>
          {selected.map(preacher => (
            <SelectedPreacherRow
              key={preacher.id}
              preacher={preacher}
              onRemove={() => onToggle(preacher)}
            />
          ))}
        </View>
      ) : null}
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder='Поиск по ФИО'
        maxLength={INPUT_LIMITS.search}
        accessibilityLabel='Поиск проповедников'
        onFocus={scrollFieldIntoView ?? undefined}
        placeholderTextColor={currentTheme.placeholder}
        style={[
          pickerStyles.searchInput,
          { borderColor: currentTheme.textMuted, color: currentTheme.text },
        ]}
      />
      <Text style={[pickerStyles.hint, { color: currentTheme.textMuted }]}>
        {`Выбрано: ${selected.length}`}
      </Text>
      {isLoading ? (
        <View style={pickerStyles.state}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : isError ? (
        <Text style={[pickerStyles.hint, { color: currentTheme.textMuted }]}>{LOAD_ERROR}</Text>
      ) : hasSearch && options.length === 0 ? (
        <Text style={[pickerStyles.hint, { color: currentTheme.textMuted }]}>{NO_RESULTS}</Text>
      ) : (
        <>
          <View {...containerProps} style={pickerStyles.list}>
            {options.map((preacher, index) => (
              <PreacherPickerRow
                key={preacher.id}
                preacher={preacher}
                listFocus={getRowFocus(index)}
                onToggle={() => onToggle(preacher)}
                isSelected={selectedIds.includes(preacher.id)}
              />
            ))}
          </View>
          {hasMore ? (
            <TouchableItem
              onPress={loadMore}
              style={[pickerStyles.loadMore, { backgroundColor: currentTheme.surface }]}
            >
              <Text style={[pickerStyles.loadMoreText, { color: currentTheme.primary }]}>
                {LOAD_MORE}
              </Text>
            </TouchableItem>
          ) : null}
        </>
      )}
    </View>
  )
}
