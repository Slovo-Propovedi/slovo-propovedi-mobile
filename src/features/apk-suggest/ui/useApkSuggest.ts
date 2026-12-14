import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  readApkSuggestDismissed,
  setApkSuggestDismissed,
  webUpdateModalVisibleAtom,
} from 'shared/model'
import { runApkInstall } from '../lib/latestApk'
import { navigateTo } from '../lib/navigate'
import { canSuggestApk, readUserAgent, resolveApkTarget } from '../lib/platform'

export interface ApkSuggestState {
  close: () => void
  install: () => void
  remember: boolean
  setRemember: (value: boolean) => void
  visible: boolean
}

/**
 * Gates the APK install suggestion: web + Android UA only, never while the
 * service-worker update modal is visible, and never after the visitor asked
 * not to show it again. On every other platform the hook does no async work.
 */
export const useApkSuggest = (): ApkSuggestState => {
  const userAgent = readUserAgent()
  const supported = canSuggestApk(Platform.OS, userAgent)
  const target = resolveApkTarget(userAgent)
  const [open, setOpen] = useState(false)
  const [remember, setRemember] = useState(false)
  const [webUpdateVisible] = useAtom(webUpdateModalVisibleAtom)
  const persistDismissed = useAction(setApkSuggestDismissed)

  useEffect(() => {
    if (!supported) return

    let cancelled = false
    void readApkSuggestDismissed().then(stored => {
      if (!cancelled && stored !== true) setOpen(true)
    })

    return () => {
      cancelled = true
    }
  }, [supported])

  const persistIfRemembered = () => {
    if (!remember) return

    void persistDismissed(true).catch((error: unknown) => {
      console.error('Failed to store the APK suggestion dismissal:', error)
    })
  }

  const close = () => {
    setOpen(false)
    persistIfRemembered()
  }

  const install = () => {
    setOpen(false)
    persistIfRemembered()
    void runApkInstall({ navigate: navigateTo, target })
  }

  return { close, install, remember, setRemember, visible: open && !webUpdateVisible }
}
