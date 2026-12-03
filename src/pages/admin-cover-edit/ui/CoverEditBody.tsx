import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { type CoverDrafts } from '../lib/useCoverEdit'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentsRow } from './BlurhashComponentsRow'
import { BlurhashPreview } from './BlurhashPreview'
import { ColorRow } from './ColorRow'
import { styles } from './styles'

const RECALCULATE_LABEL = 'Пересчитать цвета и BlurHash'
const PRIMARY_LABEL = 'Основной цвет'
const BOTTOM_LABEL = 'Цвет нижней полосы'

export const CoverEditBody = ({
  components,
  drafts,
  isEyedropperBusy,
  isRecalculating,
  onChangeColor,
  onChangeComponents,
  onOpenPalette,
  onRecalculate,
  onToggleEyedropper,
  pendingBlurhash,
  previewBlurhash,
  samplingField,
}: {
  components: BlurhashComponents
  drafts: CoverDrafts
  isEyedropperBusy: boolean
  isRecalculating: boolean
  onChangeColor: (field: keyof CoverDrafts, color: null | string) => void
  onChangeComponents: (components: BlurhashComponents) => void
  onOpenPalette: (field: keyof CoverDrafts) => void
  onRecalculate: () => void
  onToggleEyedropper: (field: keyof CoverDrafts) => void
  pendingBlurhash: null | string
  previewBlurhash: null | string
  samplingField: keyof CoverDrafts | null
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
      <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>Цвета и BlurHash</Text>
      <ColorRow
        label={PRIMARY_LABEL}
        color={drafts.primaryColor}
        isSampling={samplingField === 'primaryColor'}
        onOpenPalette={() => onOpenPalette('primaryColor')}
        onChange={color => onChangeColor('primaryColor', color)}
        isEyedropperBusy={isEyedropperBusy && samplingField === null}
        onToggleEyedropper={() => onToggleEyedropper('primaryColor')}
      />
      <ColorRow
        label={BOTTOM_LABEL}
        color={drafts.bottomColor}
        isSampling={samplingField === 'bottomColor'}
        onOpenPalette={() => onOpenPalette('bottomColor')}
        onChange={color => onChangeColor('bottomColor', color)}
        onToggleEyedropper={() => onToggleEyedropper('bottomColor')}
        isEyedropperBusy={isEyedropperBusy && samplingField === null}
      />
      <BlurhashComponentsRow components={components} onChange={onChangeComponents} />
      <Pressable
        onPress={onRecalculate}
        disabled={isRecalculating}
        accessibilityRole='button'
        accessibilityLabel={RECALCULATE_LABEL}
        style={[styles.primaryButton, { backgroundColor: currentTheme.primary }]}
      >
        {isRecalculating ? (
          <ActivityIndicator color={currentTheme.onPrimary} />
        ) : (
          <Text style={[styles.primaryButtonText, { color: currentTheme.onPrimary }]}>
            {RECALCULATE_LABEL}
          </Text>
        )}
      </Pressable>
      {pendingBlurhash ? (
        <Text style={[styles.fileCaption, { color: currentTheme.textMuted }]}>
          Новый BlurHash не сохранён — он уйдёт вместе с сохранением цветов.
        </Text>
      ) : null}
      <View style={{ marginTop: 16 }}>
        <BlurhashPreview hash={previewBlurhash} />
      </View>
    </View>
  )
}
