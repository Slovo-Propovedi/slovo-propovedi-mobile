import { getApplicationId } from 'apk-installer'
import { isTVPlatform } from './isTVPlatform'

export const isTvArtifactTarget = async (deps?: {
  getApplicationId?: () => Promise<null | string>
  isTV?: () => boolean
}): Promise<boolean> => {
  const applicationId = await (deps?.getApplicationId ?? getApplicationId)()
  if (applicationId?.endsWith('.tv')) return true
  return (deps?.isTV ?? isTVPlatform)()
}
