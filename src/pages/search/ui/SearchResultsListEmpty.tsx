import { EmptyState } from 'shared/ui'
import { SearchResultsSkeleton } from './SearchResultsSkeleton'

const NO_RESULTS_MESSAGE = 'Ничего не найдено'

export const SearchResultsListEmpty = ({
  isLoading,
  rowGutter,
  showEmptyState,
}: {
  isLoading: boolean
  rowGutter?: number
  showEmptyState: boolean
}) => {
  if (isLoading) return <SearchResultsSkeleton rowGutter={rowGutter} />
  if (showEmptyState) return <EmptyState message={NO_RESULTS_MESSAGE} />

  return null
}
