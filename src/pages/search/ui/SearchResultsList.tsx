import { useSearchResultsListFocus } from '../lib/useSearchResultsListFocus'
import { SearchGroupList } from './SearchGroupList'
import { type SearchResultsListProps } from './SearchResultsList.types'

// Sermon rows carry the ⋯ menu stop; playlist/preacher rows are single stops.
const SERMON_STOPS_PER_ROW = 2
const SINGLE_STOP_PER_ROW = 1

const groupItemCount = ({ group, paged }: Pick<SearchResultsListProps, 'group' | 'paged'>) => {
  if (group === 'sermons') return paged.sermons.items.length
  if (group === 'playlists') return paged.playlists.items.length

  return paged.preachers.items.length
}

/**
 * Search results list for the selected group, wired into the shared list-focus
 * model: the results container is a D-pad entry target with a focus ring and
 * hint chip, and rows rove through their gates inside it.
 * @param props - Group data, actions, gutter and onboarding wrappers.
 */
export const SearchResultsList = (props: SearchResultsListProps) => {
  const elementsPerRow = props.group === 'sermons' ? SERMON_STOPS_PER_ROW : SINGLE_STOP_PER_ROW
  const focus = useSearchResultsListFocus({
    elementCount: groupItemCount(props) * elementsPerRow,
    elementsPerRow,
  })

  return <SearchGroupList {...props} focus={focus} />
}
