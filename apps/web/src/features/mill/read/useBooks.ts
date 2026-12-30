import { useGetMillQuery } from '../../../api/endpoints'
import { useFeature } from '../../bond'

// The shelf stands at the mill, so it opens with it
export function useBooks() {
  const open = useFeature('mill')
  const books = useGetMillQuery(undefined, { skip: !open }).data?.books ?? null
  return { open, books, owned: books?.reduce((sum, { owned }) => sum + owned, 0) ?? 0 }
}
