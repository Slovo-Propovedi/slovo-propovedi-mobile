import { useNavigation } from 'expo-router'
import { useLayoutEffect } from 'react'
import { OnboardingHelpRow, OnboardingTarget } from 'features/onboarding'
import { HistoryHeaderMenu } from './HistoryHeaderMenu'

/**
 * Installs the history screen's native header right control (the header menu)
 * wrapped in its onboarding target and help row.
 */
export const useHistoryHeaderOptions = () => {
  const navigation = useNavigation()

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <OnboardingHelpRow>
          <OnboardingTarget id='history.header-menu'>
            <HistoryHeaderMenu />
          </OnboardingTarget>
        </OnboardingHelpRow>
      ),
    })
    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation])
}
