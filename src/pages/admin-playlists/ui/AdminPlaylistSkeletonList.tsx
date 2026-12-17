import { AdminPlaylistRow } from './AdminPlaylistRow'

const SKELETON_ROWS = 6

export const AdminPlaylistSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <AdminPlaylistRow.Skeleton key={index} />
    ))}
  </>
)
