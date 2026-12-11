import { SoundSettingsBottomSheet } from '../SoundSettingsBottomSheet/SoundSettingsBottomSheet'

// Sound-settings sheet layered above the fullscreen player. The queue has no
// sheet at all: it renders inline inside the content (PlaylistInlineView).
export const FullscreenSheets = ({
  closeSoundSettings,
  showSoundSettings,
}: {
  closeSoundSettings: () => void
  showSoundSettings: boolean
}) => (showSoundSettings ? <SoundSettingsBottomSheet onClose={closeSoundSettings} /> : null)
