import { useAction } from '@reatom/npm-react'
import * as Clipboard from 'expo-clipboard'
import { ENV } from '../config/env'
import { showToast } from '../model/toast'
import { shareLink } from './shareLink'

const COPIED_MESSAGE = 'Ссылка скопирована'
const SHARE_ERROR_MESSAGE = 'Не удалось поделиться. Попробуйте ещё раз'

export const buildSermonShareUrl = (sermonId: string) =>
  `https://${ENV.webHostname}/listen?sermon=${encodeURIComponent(sermonId)}`

export const useSermonShare = (sermon: { id: string; title: string }) => {
  const showToastAction = useAction(showToast)
  const shareUrl = buildSermonShareUrl(sermon.id)
  const shareText = `${sermon.title} — ${shareUrl}`

  const sendShareLink = async () => {
    const result = await shareLink({ text: shareText, url: shareUrl })
    if (result === 'copied') showToastAction(COPIED_MESSAGE)
    if (result === 'error') showToastAction(SHARE_ERROR_MESSAGE)
  }

  const copyShareLink = async () => {
    try {
      await Clipboard.setStringAsync(shareText)
      showToastAction(COPIED_MESSAGE)
    } catch (error) {
      console.warn('copyShareLink failed:', error)
      showToastAction(SHARE_ERROR_MESSAGE)
    }
  }

  return { copyShareLink, sendShareLink, shareUrl }
}
