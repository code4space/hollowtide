import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import type { Resource } from '@hollowtide/contracts'
import type {
  AddStaffBody, AdminLoginBody, AdminPasswordBody, AdminSelf, AdminSetupBody, AuditEntry, AuditQuery, BackupLine, Catalogue, ConfirmedDeed, Deed, EditFamiliarBody, EditStaffBody, ExperienceBody, FamiliarLine, FamiliarsQuery,
  GiveFamiliarBody, LedgerLine, OverviewView, Paged, PlayerLine, PlayerSheet, PlayersQuery, RecoveryIssued, ResourcesBody, SetupIssued, StaffLine, StatusBody, UnlockBody,
} from '@hollowtide/contracts/admin'

const rawQuery = fetchBaseQuery({ baseUrl: `${window.location.origin}/api/admin`, credentials: 'same-origin', timeout: 30_000, headers: { 'X-Requested-With': 'office' } })
const urlOf = (args: string | FetchArgs) => (typeof args === 'string' ? args : args.url)

const officeQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawQuery(args, api, extra)
  // Signed out elsewhere, or away too long
  if (result.error?.status === 401 && !['session', 'setup'].includes(urlOf(args))) api.dispatch(officeApi.util.resetApiState())
  return result
}

const filled = (params: object) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== false))
export type On<T> = T & { player: string }
const post = <T extends { player: string }>(path: (body: T) => string) => ({ player, ...body }: T) => ({ url: `players/${player}/${path({ player, ...body } as T)}`, method: 'POST', body })
const at = (path: string) => () => path

export const officeApi = createApi({
  reducerPath: 'office',
  baseQuery: officeQuery,
  tagTypes: ['Self', 'Overview', 'Players', 'Player', 'Familiars', 'Ledger', 'Backups', 'Audit', 'Staff'],
  // Somebody else may have changed it meanwhile
  refetchOnMountOrArgChange: true,
  endpoints: (build) => {
    const DONE = ['Overview', 'Players', 'Player', 'Familiars', 'Ledger', 'Backups', 'Audit'] as const
    const afterDeed = { invalidatesTags: [...DONE] }
    const afterStaff = { invalidatesTags: ['Staff', 'Audit', 'Overview'] as ('Staff' | 'Audit' | 'Overview')[] }
    // A refused try leaves the form and its message alone
    const onceInside = { invalidatesTags: (self?: AdminSelf) => (self ? ['Self' as const] : []) }
    return {
      getSelf: build.query<AdminSelf, void>({ query: () => 'session', providesTags: ['Self'] }),
      signIn: build.mutation<AdminSelf, AdminLoginBody>({ query: (body) => ({ url: 'session', method: 'POST', body }), ...onceInside }),
      setUp: build.mutation<AdminSelf, AdminSetupBody>({ query: (body) => ({ url: 'setup', method: 'POST', body }), ...onceInside }),
      signOut: build.mutation<null, void>({
        query: () => ({ url: 'session', method: 'DELETE' }),
        async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
          await Promise.resolve(queryFulfilled).catch(() => null)
          dispatch(officeApi.util.resetApiState())
        },
      }),
      changeOwnPassword: build.mutation<AdminSelf, AdminPasswordBody>({ query: (body) => ({ url: 'password', method: 'POST', body }) }),

      getCatalogue: build.query<Catalogue, void>({ query: () => 'catalogue', keepUnusedDataFor: 3600 }),
      getOverview: build.query<OverviewView, void>({ query: () => 'overview', providesTags: ['Overview'] }),
      getPlayers: build.query<Paged<PlayerLine>, PlayersQuery>({ query: (params) => ({ url: 'players', params: filled(params) }), providesTags: ['Players'] }),
      getPlayer: build.query<PlayerSheet, string>({ query: (id) => `players/${id}`, providesTags: ['Player'] }),
      getFamiliars: build.query<Paged<FamiliarLine>, On<FamiliarsQuery>>({ query: ({ player, ...params }) => ({ url: `players/${player}/familiars`, params: filled(params) }), providesTags: ['Familiars'] }),
      getLedger: build.query<Paged<LedgerLine>, On<{ page: number; resource?: Resource }>>({ query: ({ player, ...params }) => ({ url: `players/${player}/ledger`, params: filled(params) }), providesTags: ['Ledger'] }),
      getBackups: build.query<BackupLine[], string>({ query: (id) => `players/${id}/backups`, providesTags: ['Backups'] }),
      getAudit: build.query<Paged<AuditEntry>, AuditQuery>({ query: (params) => ({ url: 'audit', params: filled(params) }), providesTags: ['Audit'] }),

      changeResources: build.mutation<AuditEntry, On<ResourcesBody>>({ query: post(at('resources')), ...afterDeed }),
      setExperience: build.mutation<AuditEntry, On<ExperienceBody>>({ query: post(at('experience')), ...afterDeed }),
      giveFamiliar: build.mutation<AuditEntry, On<GiveFamiliarBody>>({ query: post(at('familiars')), ...afterDeed }),
      editFamiliar: build.mutation<AuditEntry, On<EditFamiliarBody & { id: string }>>({ query: ({ player, id, ...body }) => ({ url: `players/${player}/familiars/${id}`, method: 'PUT', body }), ...afterDeed }),
      moveFamiliar: build.mutation<AuditEntry, On<Deed & { id: string; way: 'remove' | 'return' }>>({ query: ({ player, id, way, ...body }) => ({ url: `players/${player}/familiars/${id}/${way}`, method: 'POST', body }), ...afterDeed }),
      unlock: build.mutation<AuditEntry, On<UnlockBody>>({ query: post(at('unlocks')), ...afterDeed }),
      setStatus: build.mutation<AuditEntry, On<StatusBody>>({ query: post(at('status')), ...afterDeed }),
      signOutPlayer: build.mutation<AuditEntry, On<Deed>>({ query: post(at('sign-out')), ...afterDeed }),
      issueRecovery: build.mutation<RecoveryIssued, On<Deed>>({ query: post(at('recovery')), ...afterDeed }),
      resetPlayer: build.mutation<AuditEntry, On<ConfirmedDeed>>({ query: post(at('reset')), ...afterDeed }),
      restorePlayer: build.mutation<AuditEntry, On<ConfirmedDeed & { backup: string }>>({ query: ({ player, backup, ...body }) => ({ url: `players/${player}/backups/${backup}/restore`, method: 'POST', body }), ...afterDeed }),

      getStaff: build.query<StaffLine[], void>({ query: () => 'staff', providesTags: ['Staff'] }),
      addStaff: build.mutation<SetupIssued, AddStaffBody>({ query: (body) => ({ url: 'staff', method: 'POST', body }), ...afterStaff }),
      editStaff: build.mutation<AuditEntry, EditStaffBody & { id: string }>({ query: ({ id, ...body }) => ({ url: `staff/${id}`, method: 'PUT', body }), ...afterStaff }),
      renewStaff: build.mutation<SetupIssued, Deed & { id: string }>({ query: ({ id, ...body }) => ({ url: `staff/${id}/setup`, method: 'POST', body }), ...afterStaff }),
    }
  },
})

export const {
  useGetSelfQuery, useSignInMutation, useSetUpMutation, useSignOutMutation, useChangeOwnPasswordMutation,
  useGetCatalogueQuery, useGetOverviewQuery, useGetPlayersQuery, useGetPlayerQuery, useGetFamiliarsQuery, useGetLedgerQuery, useGetBackupsQuery, useGetAuditQuery,
  useChangeResourcesMutation, useSetExperienceMutation, useGiveFamiliarMutation, useEditFamiliarMutation, useMoveFamiliarMutation, useUnlockMutation,
  useSetStatusMutation, useSignOutPlayerMutation, useIssueRecoveryMutation, useResetPlayerMutation, useRestorePlayerMutation,
  useGetStaffQuery, useAddStaffMutation, useEditStaffMutation, useRenewStaffMutation,
} = officeApi
