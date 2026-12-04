import { StyleSheet } from 'react-native'
import { COLORS, FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  container: { flex: 1 },
  controls: { flexDirection: 'row', gap: INDENTS.low, marginTop: INDENTS.low },
  empty: { alignItems: 'center', paddingVertical: INDENTS.high },
  footer: { alignItems: 'center', paddingVertical: INDENTS.medium },
  gridRow: { gap: INDENTS.low },
  gridRowSeparator: { height: INDENTS.low },
  header: { paddingBottom: INDENTS.medium },
  listContent: { padding: INDENTS.medium },
  progressFill: { backgroundColor: COLORS.primary, height: '100%' },
  progressTrack: {
    borderRadius: RADIUSES.low,
    height: 6,
    marginTop: INDENTS.low,
    overflow: 'hidden',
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
  tile: { borderRadius: RADIUSES.middle, overflow: 'hidden' },
  tileImage: { borderRadius: RADIUSES.low, width: '100%' },
  tileName: {
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: INDENTS.low,
    minHeight: 36,
    paddingBottom: INDENTS.low,
    paddingHorizontal: INDENTS.low,
  },
  title: { fontSize: FONT_SIZES.h2, fontWeight: '700' },
})
