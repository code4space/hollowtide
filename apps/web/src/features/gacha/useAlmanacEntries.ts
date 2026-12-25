import { useGetAlmanacQuery } from '../../api/endpoints'
import { useFeature } from '../bond'

// Nothing until the guide has handed over the Almanac
export function useAlmanacEntries() {
  const open = useFeature('almanac')
  const { data } = useGetAlmanacQuery(undefined, { skip: !open })
  return open ? data?.entries : undefined
}
