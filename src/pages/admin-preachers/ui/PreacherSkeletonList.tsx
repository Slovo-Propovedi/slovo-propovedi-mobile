import { PreacherRow } from './PreacherRow'

const SKELETON_ROWS = 6

export const PreacherSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <PreacherRow.Skeleton key={index} />
    ))}
  </>
)
