import { getDocumentAsync } from 'expo-document-picker'
import { type PickedUploadAsset } from 'shared/api'
import { getFileKindConfig, isAllowedExtension } from './fileKinds'

const IMAGE_KIND = getFileKindConfig('image')

/**
 * Opens the system picker for a cover image. Cancelling returns null; a file with
 * a non-image extension throws the canonical rejection message so the caller can
 * surface it as a toast before any network call.
 * @returns The picked asset or null when the user cancels.
 */
export const pickCoverImage = async (): Promise<null | PickedUploadAsset> => {
  const result = await getDocumentAsync({
    copyToCacheDirectory: true,
    multiple: false,
    type: IMAGE_KIND.mimeTypes,
  })
  if (result.canceled) return null

  const asset = result.assets[0]
  if (!isAllowedExtension('image', asset.name)) throw new Error(IMAGE_KIND.rejectMessage)

  return asset
}
