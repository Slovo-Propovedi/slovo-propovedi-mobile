import { StyleSheet, View } from 'react-native'
import { AdminSkeletonRow, SkeletonBar } from 'shared/ui/admin-skeleton'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

const AVATAR_SIZE = 56

// Плейсхолдер строки каталога проповедников: аватарка и ФИО.
export const PreacherRowSkeleton = () => (
  <AdminSkeletonRow>
    <View style={styles.mediaRow}>
      <SkeletonBar style={styles.avatar} />
      <SkeletonBar style={styles.name} />
    </View>
  </AdminSkeletonRow>
)

const styles = StyleSheet.create({
  avatar: {
    borderRadius: RADIUSES.low,
    height: AVATAR_SIZE,
    width: AVATAR_SIZE,
  },
  mediaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
  },
  name: {
    height: FONT_SIZES.lg,
    width: '60%',
  },
})
