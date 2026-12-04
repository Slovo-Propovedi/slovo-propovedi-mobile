import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAdminFormHeader } from 'widgets/admin-form-header'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { type CoverDrafts, type CoverField } from '../lib/coverDraft'
import { useCoverChangeImage } from '../lib/useCoverChangeImage'
import { useCoverEdit } from '../lib/useCoverEdit'
import { type BlurhashComponents, useCoverRecalculate } from '../lib/useCoverRecalculate'
import { useCoverSampling } from '../lib/useCoverSampling'
import { useEyedropper } from '../lib/useEyedropper'
import { CoverDimensions } from './CoverDimensions'
import { CoverEditBody } from './CoverEditBody'
import { CoverEditFallback } from './CoverEditFallback'
import { CoverLabelField } from './CoverLabelField'
import { CoverPreview } from './CoverPreview'
import { CoverSamplingOverlay } from './CoverSamplingOverlay'
import { CoverZoomViewer } from './CoverZoomViewer'
import { PalettePickerModal } from './PalettePickerModal'
import { styles } from './styles'

const FALLBACK_ROUTE: Href = '/admin/covers'
const TITLE = 'Обложка'
const DEFAULT_COMPONENTS: BlurhashComponents = { linear: true, x: 3, y: 2 }
const FALLBACK_COLOR = '#ffffff'

export const AdminCoverEditScreen = () => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id ?? ''
  const edit = useCoverEdit(id)
  const eyedropper = useEyedropper(edit.cover?.fileUrl ?? null)
  const sampling = useCoverSampling({ prepare: eyedropper.prepare, setColor: edit.setColor })
  const [paletteField, setPaletteField] = useState<keyof CoverDrafts | null>(null)
  const [components, setComponents] = useState(DEFAULT_COMPONENTS)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  const [imageSize, setImageSize] = useState<{ height: number; width: number } | null>(null)
  const { isRecalculating, recalculate } = useCoverRecalculate(id)
  const { changeImage, isChanging } = useCoverChangeImage(id, next => {
    sampling.close()
    edit.applyChangedImage(next)
  })

  const handleRecalculate = async (field: CoverField) => {
    const next = await recalculate(field, components)
    if (next) edit.applyRecalculatedField(field, next)
  }

  const handleSave = async () => {
    if (await edit.save()) router.back()
  }
  const headerOptions = useAdminFormHeader({
    fallbackRoute: FALLBACK_ROUTE,
    isDirty: edit.isDirty,
    isSubmitting: edit.isSaving,
    onSave: () => void handleSave(),
    title: edit.cover?.label || TITLE,
  })

  if (!edit.cover) return <CoverEditFallback isNotFound={edit.isNotFound} />

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <SafeAreaView
        edges={['bottom']}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        <Stack.Screen options={headerOptions} />
        <ScrollView contentContainerStyle={styles.listContent}>
          <CoverPreview
            isChanging={isChanging}
            uri={edit.cover.fileUrl}
            onImageSize={setImageSize}
            onChangeImage={() => void changeImage()}
            onOpenViewer={() => setIsViewerOpen(true)}
          />
          <Text style={[styles.fileCaption, { color: currentTheme.textMuted }]}>
            {edit.cover.fileName}
          </Text>
          <CoverDimensions cover={edit.cover} />
          <CoverLabelField label={edit.label} onChangeLabel={edit.setLabel} />
          <CoverEditBody
            drafts={edit.drafts}
            components={components}
            onChangeColor={edit.setColor}
            onOpenPalette={setPaletteField}
            isRecalculating={isRecalculating}
            onChangeComponents={setComponents}
            pendingBlurhash={edit.pendingBlurhash}
            preparingField={sampling.preparingField}
            samplingField={sampling.session?.field ?? null}
            onRecalculate={field => void handleRecalculate(field)}
            onToggleEyedropper={field => void sampling.toggle(field)}
            previewBlurhash={edit.pendingBlurhash ?? edit.cover.blurhash}
            aspectRatio={imageSize ? imageSize.width / imageSize.height : null}
          />
        </ScrollView>
        <CoverZoomViewer
          visible={isViewerOpen}
          uri={edit.cover.fileUrl}
          onClose={() => setIsViewerOpen(false)}
        />
        {sampling.session ? (
          <CoverSamplingOverlay
            uri={edit.cover.fileUrl}
            onClose={sampling.close}
            sample={eyedropper.sample}
            onConfirm={sampling.confirm}
            mode={sampling.session.mode}
            buffer={sampling.session.buffer}
            initialColor={edit.drafts[sampling.session.field] ?? FALLBACK_COLOR}
          />
        ) : null}
        <PalettePickerModal
          visible={paletteField !== null}
          onClose={() => setPaletteField(null)}
          selectedColor={paletteField ? edit.drafts[paletteField] : null}
          onSelect={color => {
            if (paletteField) edit.setColor(paletteField, color)
          }}
        />
      </SafeAreaView>
    </InsetSyncView>
  )
}
