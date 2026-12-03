import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAdminFormHeader } from 'widgets/admin-form-header'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useCoverChangeImage } from '../lib/useCoverChangeImage'
import { type CoverDrafts, useCoverEdit } from '../lib/useCoverEdit'
import { type BlurhashComponents, useCoverRecalculate } from '../lib/useCoverRecalculate'
import { useEyedropper } from '../lib/useEyedropper'
import { CoverEditBody } from './CoverEditBody'
import { CoverEditFallback } from './CoverEditFallback'
import { CoverPreview } from './CoverPreview'
import { CoverZoomViewer } from './CoverZoomViewer'
import { PalettePickerModal } from './PalettePickerModal'
import { styles } from './styles'

const FALLBACK_ROUTE: Href = '/admin/covers'
const TITLE = 'Обложка'
const DEFAULT_COMPONENTS: BlurhashComponents = { linear: true, x: 3, y: 2 }

export const AdminCoverEditScreen = () => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id ?? ''
  const edit = useCoverEdit(id)
  const eyedropper = useEyedropper(edit.cover?.fileUrl ?? null)
  const [samplingField, setSamplingField] = useState<keyof CoverDrafts | null>(null)
  const [paletteField, setPaletteField] = useState<keyof CoverDrafts | null>(null)
  const [components, setComponents] = useState(DEFAULT_COMPONENTS)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  const { isRecalculating, recalculate } = useCoverRecalculate(id, edit.applyRecalculated)
  const { changeImage, isChanging } = useCoverChangeImage(id, next => {
    setSamplingField(null)
    edit.applyChangedImage(next)
  })

  const handleSave = async () => {
    if (await edit.save()) router.back()
  }
  const headerOptions = useAdminFormHeader({
    fallbackRoute: FALLBACK_ROUTE,
    isDirty: edit.isDirty,
    isSubmitting: edit.isSaving,
    onSave: () => void handleSave(),
    title: TITLE,
  })

  const toggleEyedropper = async (field: keyof CoverDrafts) => {
    if (samplingField === field) {
      setSamplingField(null)

      return
    }
    if (await eyedropper.prepare()) setSamplingField(field)
  }

  const handleSampled = (color: string) => {
    if (!samplingField) return
    edit.setColor(samplingField, color)
    setSamplingField(null)
  }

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
            onSampled={handleSampled}
            buffer={eyedropper.buffer}
            sample={eyedropper.sample}
            isSampling={samplingField !== null}
            onChangeImage={() => void changeImage()}
            onOpenViewer={() => setIsViewerOpen(true)}
          />
          <Text style={[styles.fileCaption, { color: currentTheme.textMuted }]}>
            {edit.cover.fileName}
          </Text>
          <CoverEditBody
            drafts={edit.drafts}
            components={components}
            samplingField={samplingField}
            onChangeColor={edit.setColor}
            onOpenPalette={setPaletteField}
            isRecalculating={isRecalculating}
            onChangeComponents={setComponents}
            pendingBlurhash={edit.pendingBlurhash}
            isEyedropperBusy={eyedropper.isLoading}
            onRecalculate={() => void recalculate(components)}
            onToggleEyedropper={field => void toggleEyedropper(field)}
            previewBlurhash={edit.pendingBlurhash ?? edit.cover.blurhash}
          />
        </ScrollView>
        <CoverZoomViewer
          visible={isViewerOpen}
          uri={edit.cover.fileUrl}
          onClose={() => setIsViewerOpen(false)}
        />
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
