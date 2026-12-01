import { EmptyState } from 'shared/ui'
import { SearchResultsSkeleton } from './SearchResultsSkeleton'

const NO_RESULTS_MESSAGE = 'Ничего не найдено'

export const SearchResultsListEmpty = ({
  isLoading,
  showEmptyState,
}: {
  isLoading: boolean
  showEmptyState: boolean
}) => {
  if (isLoading) return <SearchResultsSkeleton />
  if (showEmptyState) return <EmptyState message={NO_RESULTS_MESSAGE} />

  return null
}
