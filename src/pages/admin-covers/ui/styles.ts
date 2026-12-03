import { StyleSheet } from 'react-native'
import { COLORS, FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  container: { flex: 1 },
  empty: { alignItems: 'center', paddingVertical: INDENTS.high },
  gridRow: { gap: INDENTS.low },
  header: { paddingBottom: INDENTS.medium },
  listContent: { padding: INDENTS.medium },
  progressFill: { backgroundColor: COLORS.primary, height: '100%' },
  progressTrack: {
    borderRadius: RADIUSES.low,
    height: 6,
    marginTop: INDENTS.low,
    overflow: 'hidden',
  },
  subtitle: { fontSize: FONT_SIZES.sm, marginTop: INDENTS.lowest },
  tile: { borderRadius: RADIUSES.middle, overflow: 'hidden' },
  tileImage: { borderRadius: RADIUSES.low, width: '100%' },
  tileName: { fontSize: FONT_SIZES.sm, fontWeight: '600', marginTop: INDENTS.lowest },
  title: { fontSize: FONT_SIZES.h2, fontWeight: '700' },
})
