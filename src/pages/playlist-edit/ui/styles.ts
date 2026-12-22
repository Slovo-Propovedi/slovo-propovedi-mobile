import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

// Стили экрана редактирования локального плейлиста: поле названия, заголовок
// списка и сам drag-список (действия живут в шапке и в строках).
export const styles = StyleSheet.create({
  count: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: INDENTS.medium,
    marginTop: INDENTS.medium,
  },
  field: {
    paddingHorizontal: INDENTS.medium,
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: INDENTS.medium,
  },
})
