import { Text, View } from 'react-native'
import { FormGroupTitle } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { type CoverDrafts, type CoverField } from '../lib/coverDraft'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentsRow } from './BlurhashComponentsRow'
import { BlurhashPreview } from './BlurhashPreview'
import { ColorRow } from './ColorRow'
import { RegenerateButton } from './RegenerateButton'
import { styles } from './styles'

const COLORS_TITLE = 'Цвета'
const BLURHASH_TITLE = 'Блюрхеш'
const PRIMARY_LABEL = 'Основной цвет'
const BOTTOM_LABEL = 'Цвет нижней полосы'
const REGENERATE_PRIMARY_LABEL = 'Перегенерировать основной цвет'
const REGENERATE_BOTTOM_LABEL = 'Перегенерировать нижний цвет'
const REGENERATE_BLURHASH_LABEL = 'Перегенерировать блюрхеш'
const PENDING_NOTE = 'Новый BlurHash не сохранён — он уйдёт вместе с сохранением цветов.'

export const CoverEditBody = ({
  aspectRatio,
  components,
  drafts,
  isEditable,
  isRecalculating,
  onChangeColor,
  onChangeComponents,
  onOpenPalette,
  onRecalculate,
  onToggleEyedropper,
  pendingBlurhash,
  preparingField,
  previewBlurhash,
  samplingField,
}: {
  aspectRatio: null | number
  components: BlurhashComponents
  drafts: CoverDrafts
  isEditable: boolean
  isRecalculating: (field: CoverField) => boolean
  onChangeColor: (field: keyof CoverDrafts, color: null | string) => void
  onChangeComponents: (components: BlurhashComponents) => void
  onOpenPalette: (field: keyof CoverDrafts) => void
  onRecalculate: (field: CoverField) => void
  onToggleEyedropper: (field: keyof CoverDrafts) => void
  pendingBlurhash: null | string
  preparingField: keyof CoverDrafts | null
  previewBlurhash: null | string
  samplingField: keyof CoverDrafts | null
}) => {
  const { currentTheme } = useTheme()
  const titleStyle = [styles.sectionTitle, { color: currentTheme.text }]
  const blurhashTitleStyle = [titleStyle, styles.sectionTitleInline]

  return (
    <>
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
        <FormGroupTitle style={titleStyle}>{COLORS_TITLE}</FormGroupTitle>
        <ColorRow
          label={PRIMARY_LABEL}
          isDisabled={!isEditable}
          color={drafts.primaryColor}
          regenerateLabel={REGENERATE_PRIMARY_LABEL}
          isSampling={samplingField === 'primaryColor'}
          isRecalculating={isRecalculating('primaryColor')}
          onRecalculate={() => onRecalculate('primaryColor')}
          onOpenPalette={() => onOpenPalette('primaryColor')}
          isEyedropperBusy={preparingField === 'primaryColor'}
          onChange={color => onChangeColor('primaryColor', color)}
          onToggleEyedropper={() => onToggleEyedropper('primaryColor')}
        />
        <ColorRow
          label={BOTTOM_LABEL}
          isDisabled={!isEditable}
          color={drafts.bottomColor}
          regenerateLabel={REGENERATE_BOTTOM_LABEL}
          isSampling={samplingField === 'bottomColor'}
          isRecalculating={isRecalculating('bottomColor')}
          onRecalculate={() => onRecalculate('bottomColor')}
          onOpenPalette={() => onOpenPalette('bottomColor')}
          isEyedropperBusy={preparingField === 'bottomColor'}
          onChange={color => onChangeColor('bottomColor', color)}
          onToggleEyedropper={() => onToggleEyedropper('bottomColor')}
        />
      </View>
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
        <View style={styles.sectionTitleRow}>
          <FormGroupTitle style={blurhashTitleStyle}>{BLURHASH_TITLE}</FormGroupTitle>
          <RegenerateButton
            isDisabled={!isEditable}
            isBusy={isRecalculating('blurhash')}
            onPress={() => onRecalculate('blurhash')}
            accessibilityLabel={REGENERATE_BLURHASH_LABEL}
          />
        </View>
        <BlurhashComponentsRow
          components={components}
          isDisabled={!isEditable}
          onChange={onChangeComponents}
        />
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
