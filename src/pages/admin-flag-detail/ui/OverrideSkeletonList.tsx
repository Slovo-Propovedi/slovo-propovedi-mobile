import { OverrideUserRow } from './OverrideUserRow'

const SKELETON_ROWS = 4

export const OverrideSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <OverrideUserRow.Skeleton key={index} />
    ))}
  </>
)
