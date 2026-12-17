import { AdminUserRow } from './AdminUserRow'

const SKELETON_ROWS = 6

export const AdminUsersSkeletonList = () => (
  <>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <AdminUserRow.Skeleton key={index} />
    ))}
  </>
)
