import type { Feature } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'

export const useFeature = (feature: Feature) => useGetPlayerQuery().data?.journey.open.includes(feature) ?? false
