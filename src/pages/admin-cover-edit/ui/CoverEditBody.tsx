import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { FormGroupTitle } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { type CoverDrafts } from '../lib/useCoverEdit'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentsRow } from './BlurhashComponentsRow'
import { BlurhashPreview } from './BlurhashPreview'
import { ColorRow } from './ColorRow'
import { styles } from './styles'

const COLORS_TITLE = 'Цвета'
const BLURHASH_TITLE = 'Блюрхеш'
const RECALCULATE_LABEL = 'Пересчитать цвета и BlurHash'
const PRIMARY_LABEL = 'Основной цвет'
const BOTTOM_LABEL = 'Цвет нижней полосы'
const PENDING_NOTE = 'Новый BlurHash не сохранён — он уйдёт вместе с сохранением цветов.'

export const CoverEditBody = ({
  aspectRatio,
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
  aspectRatio: null | number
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
  const titleStyle = [styles.sectionTitle, { color: currentTheme.text }]

  return (
    <>
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
        <FormGroupTitle style={titleStyle}>{COLORS_TITLE}</FormGroupTitle>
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
      </View>
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
        <FormGroupTitle style={titleStyle}>{BLURHASH_TITLE}</FormGroupTitle>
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
            {PENDING_NOTE}
          </Text>
        ) : null}
        <View style={{ marginTop: 16 }}>
          <BlurhashPreview hash={previewBlurhash} aspectRatio={aspectRatio} />
        </View>
      </View>
    </>
  )
}
