import { type PreacherItem } from 'entities/preacher'

export type Suggestion =
  | { avatar: null | string; category: 'preacher'; id: string; value: string }
  | { category: 'book'; value: string }

type SuggestionCategory = Suggestion['category']

export const SUGGESTION_CATEGORY_LABELS: Record<SuggestionCategory, string> = {
  book: 'книга',
  preacher: 'проповедник',
}

const CATEGORY_ORDER: Record<SuggestionCategory, number> = { book: 1, preacher: 0 }

export const getSuggestionKey = (suggestion: Suggestion): string =>
  suggestion.category === 'preacher' ? `preacher:${suggestion.id}` : `book:${suggestion.value}`

const rankMatch = (value: string, query: string): number => {
  const normalized = value.toLowerCase()
  if (normalized.startsWith(query)) return 0
  if (normalized.includes(query)) return 1
  return -1
}

/**
 * Matches the typed query against the preacher hints and book values.
 * @param preachers - Preacher hints from distinct values (`PreacherHint`).
 * @param books - Distinct book values.
 * @param query - Raw input text.
 * @param limit - Maximum number of suggestions.
 */
export const getSuggestions = (
  preachers: PreacherItem[],
  books: string[],
  query: string,
  limit: number,
): Suggestion[] => {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return []

  const allValues: Suggestion[] = [
    ...preachers.map(preacher => ({
      avatar: preacher.avatar,
      category: 'preacher' as const,
      id: preacher.id,
      value: preacher.name,
    })),
    ...books.map(value => ({ category: 'book' as const, value })),
  ]

  return allValues
    .map(suggestion => ({ rank: rankMatch(suggestion.value, normalizedQuery), suggestion }))
    .filter(({ rank }) => rank >= 0)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        CATEGORY_ORDER[a.suggestion.category] - CATEGORY_ORDER[b.suggestion.category] ||
        a.suggestion.value.localeCompare(b.suggestion.value),
    )
    .slice(0, limit)
    .map(({ suggestion }) => suggestion)
}
