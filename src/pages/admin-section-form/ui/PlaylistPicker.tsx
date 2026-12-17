import { useRef, useState } from 'react'
import { ActivityIndicator, Text, TextInput, View } from 'react-native'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { orderSelectedFirst } from 'shared/lib/utils/orderSelectedFirst'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useFormFieldScroll } from 'shared/ui/form'
import { COLORS, useTheme } from 'shared/ui/theme'
import { usePlaylistSearch } from '../lib/usePlaylistSearch'
import { pickerStyles } from './pickerStyles'
import { PlaylistPickerRow } from './PlaylistPickerRow'
import { styles } from './styles'

const LOAD_ERROR = 'Не удалось загрузить плейлисты'
const NO_RESULTS = 'Ничего не найдено'

// Поисковый список плейлистов с чекбоксами. `selectedIds` — источник истины,
// переживает поиск: выбранный плейлист остаётся выбранным, даже если скрыт, и
// идёт первым (`orderSelectedFirst`). Плейлисты грузятся целиком, без пагинации.
export const PlaylistPicker = ({
  onToggle,
  selectedIds,
}: {
  onToggle: (id: string) => void
  selectedIds: string[]
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()
  const [search, setSearch] = useState('')
  const { isError, isLoading, isSearchActive, playlists } = usePlaylistSearch(search)
  const orderedPlaylists = orderSelectedFirst(playlists, selectedIds, playlist => playlist.id)
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: orderedPlaylists.length,
    elementsPerRow: 1,
    enableSheetChain: true,
    listRef,
  })

  return (
    <View>
      <TextInput
        value={search}
        onChangeText={setSearch}
        maxLength={INPUT_LIMITS.search}
        placeholder='Поиск по названию'
        accessibilityLabel='Поиск плейлистов'
        onFocus={scrollFieldIntoView ?? undefined}
        placeholderTextColor={currentTheme.placeholder}
        style={[styles.input, { borderColor: currentTheme.textMuted, color: currentTheme.text }]}
      />
      <Text style={[styles.hint, { color: currentTheme.textMuted }]}>
        {`Выбрано: ${selectedIds.length}`}
      </Text>
      {isLoading ? (
        <View style={pickerStyles.pickerState}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : isError ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{LOAD_ERROR}</Text>
      ) : isSearchActive && playlists.length === 0 ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{NO_RESULTS}</Text>
      ) : (
        <View {...containerProps} style={pickerStyles.pickerList}>
          {orderedPlaylists.map((playlist, index) => (
            <PlaylistPickerRow
              key={playlist.id}
              playlist={playlist}
              listFocus={getRowFocus(index)}
              onToggle={() => onToggle(playlist.id)}
              isSelected={selectedIds.includes(playlist.id)}
            />
          ))}
        </View>
      )}
    </View>
  )
}
