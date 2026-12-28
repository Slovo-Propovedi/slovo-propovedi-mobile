import { createAudioPlayer } from 'expo-audio'
import { Platform } from 'react-native'
import { reportError } from 'shared/model/error-dialog'

const toSeconds = (duration: number): null | number => {
  if (!Number.isFinite(duration) || duration <= 0) return null

  return Math.round(duration)
}

const readWebAudioDuration = (uri: string): Promise<null | number> =>
  new Promise(resolve => {
    if (typeof document === 'undefined') {
      resolve(null)
      return
    }

    const audio = document.createElement('audio')
    let settled = false

    const finish = (value: null | number) => {
      if (settled) return
      settled = true
      audio.removeEventListener('loadedmetadata', handleLoaded)
      audio.removeEventListener('error', handleError)
      audio.removeAttribute('src')
      audio.load()
      resolve(value)
    }

    const handleLoaded = () => finish(toSeconds(audio.duration))
    const handleError = () => finish(null)

    audio.preload = 'metadata'
    audio.addEventListener('loadedmetadata', handleLoaded)
    audio.addEventListener('error', handleError)
    audio.src = uri
  })

const readNativeAudioDuration = async (uri: string): Promise<null | number> => {
  const player = createAudioPlayer({ uri })

  try {
    const duration = toSeconds(player.duration)
    if (duration !== null) return duration

    // Метаданные могут приехать асинхронно; короткое ожидание без воспроизведения.
    const startedAt = Date.now()
    while (Date.now() - startedAt < 2000) {
      await new Promise(resolve => {
        setTimeout(resolve, 100)
      })
      const nextDuration = toSeconds(player.duration)
      if (nextDuration !== null) return nextDuration
    }

    return toSeconds(player.duration)
  } finally {
    player.remove()
  }
}

/**
 * Читает длительность аудиофайла (в целых секундах) по локальному/удалённому URI.
 * Не воспроизводит звук. При любой ошибке возвращает null — длительность
 * косметическая и не должна блокировать форму.
 * @param uri - URI аудиофайла (file://, blob:, https://).
 */
export const readAudioFileDuration = async (uri: string): Promise<null | number> => {
  try {
    return Platform.OS === 'web'
      ? await readWebAudioDuration(uri)
      : await readNativeAudioDuration(uri)
  } catch (error) {
    reportError(error, 'Не удалось определить длительность аудио')

    return null
  }
}
