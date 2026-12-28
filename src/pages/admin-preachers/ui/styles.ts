import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

const AVATAR_SIZE = 56

export const styles = StyleSheet.create({
  avatar: {
    borderRadius: RADIUSES.low,
    height: AVATAR_SIZE,
    overflow: 'hidden',
    width: AVATAR_SIZE,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  container: { flex: 1 },
  deleteButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flexDirection: 'row',
    gap: INDENTS.low,
    justifyContent: 'center',
    marginTop: INDENTS.highest,
    paddingVertical: INDENTS.medium,
  },
  deleteLabel: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  errorBanner: {
    borderRadius: RADIUSES.low,
    marginBottom: INDENTS.medium,
    padding: INDENTS.medium,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
  },
  footer: { alignItems: 'center', paddingVertical: INDENTS.medium },
  formContent: {
    padding: INDENTS.medium,
    paddingBottom: INDENTS.highest,
  },
  header: { paddingBottom: INDENTS.medium },
  listContent: { padding: INDENTS.medium },
  row: {
    alignItems: 'center',
    borderRadius: RADIUSES.middle,
    flexDirection: 'row',
    gap: INDENTS.medium,
    marginBottom: INDENTS.medium,
    padding: INDENTS.medium,
  },
  rowName: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
  },
  searchInput: {
    borderRadius: RADIUSES.low,
    borderWidth: 1,
    flex: 1,
    fontSize: FONT_SIZES.base,
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  searchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    marginTop: INDENTS.medium,
  },
  subtitle: { fontSize: FONT_SIZES.sm, marginTop: INDENTS.lowest },
  title: { fontSize: FONT_SIZES.h2, fontWeight: '700' },
})
