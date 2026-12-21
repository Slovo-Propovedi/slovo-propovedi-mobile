import { NetworkBanner, ServerErrorToast } from 'widgets/network-status'
import { UpdateDialogRoot } from 'widgets/update-status'
import { ApkSuggestModal } from 'features/apk-suggest'
import { OnboardingTourOverlay } from 'features/onboarding'
import { WebUpdateModal } from 'features/web-update'
import { ArrowHintOverlay, Toast } from 'shared/ui'
import { GlobalConfirmDialog } from 'shared/ui/confirm-dialog'
import { GlobalErrorDialog } from 'shared/ui/error-dialog'

// App-level overlays mounted once under the root stack. Composed here so the
// root layout stays within the file-size budget without dropping spacing.
export const RootOverlays = () => (
  <>
    <NetworkBanner />
    <ServerErrorToast />
    <Toast />
    <UpdateDialogRoot />
    <WebUpdateModal />
    <ApkSuggestModal />
    <GlobalErrorDialog />
    <GlobalConfirmDialog />
    <OnboardingTourOverlay />
    <ArrowHintOverlay />
  </>
)
