import { HelpHeaderButton, OnboardingTarget } from 'features/onboarding'
import { useHasFinePointer } from 'shared/lib/hooks/useHasFinePointer'
import { isTVPlatform } from 'shared/lib/tv'
import { RefreshButton } from 'shared/ui'
import { AdminShieldButton } from './AdminShieldButton'

// The «Слушать» header actions, shared by the compact title row and the wide overlay.
export const ListenTopActions = ({
  onRefresh,
  refreshing,
  showAdminButton,
}: {
  onRefresh: () => Promise<void> | void
  refreshing: boolean
  showAdminButton: boolean
}) => {
  // The tour target wraps the button only while it is shown (mouse or TV) so
  // onboarding can spotlight it on desktop; the whatsNew cards are plain cards
  // with no route or target of their own.
  const hasFinePointer = useHasFinePointer()
  const showRefreshButton = hasFinePointer || isTVPlatform()

  return (
    <>
      {showRefreshButton && (
        <OnboardingTarget id='listen.refresh-button'>
          <RefreshButton onRefresh={onRefresh} refreshing={refreshing} />
        </OnboardingTarget>
      )}
      {showAdminButton && <AdminShieldButton />}
      <HelpHeaderButton />
    </>
  )
}
