import { createApi } from '@reduxjs/toolkit/query/react'
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'
import { baseQuery, CSRF_HEADER, refreshSession } from './client'
import type {
  ActiveBattleResponse, AdventureStep, AdventureView, AlmanacPage, AlmanacView, AuthResponse, BattleActionBody, BattleStep, ClaimResult, CreatureView, Credentials, CurrentDuelResponse,
  DrawBody, DuelLobbyView, DuelStep, DuelTeamBody, Element, EvolveResult, FriendsView, GachaState, InviteToDuelBody, JoinDuelBody, JournalView, LeaderboardView, MilestoneResult, OddsResponse, PlayerView, Role, RosterPage, RosterSort, TeamView,
  StartBattleBody, StartExpeditionBody, StarterResponse, StartTowerBody, ThrowBody, ThrowResult, TowerStep, TowerView,
} from '@hollowtide/contracts'
import { signedIn, signedOut } from './session'

export interface RosterQuery {
  page: number
  sort: RosterSort
  role?: Role
  element?: Element
  search?: string
  // Only driftkin that could evolve now
  ready?: boolean
}

// Places can pay out, so balances refresh
const afterTravel = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<AdventureStep>) => storeAdventure(lifecycle),
  // A lost reply may have opened a battle
  invalidatesTags: (_result: unknown, error: unknown): ('Adventure' | 'Battle' | 'Player' | 'Gacha')[] => (error ? ['Adventure', 'Battle'] : ['Player', 'Gacha']),
}

const afterClimb = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<TowerStep>) => storeTower(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown): ('Tower' | 'Battle' | 'Player' | 'Gacha')[] => (error ? ['Tower', 'Battle'] : ['Player', 'Gacha']),
}

// Someone else may have changed it first
const inLobby = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<DuelLobbyView>) => storeLobby(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown): ('Lobby' | 'Duel' | 'Friends')[] => (error ? ['Lobby', 'Duel', 'Friends'] : []),
}

const amongFriends = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<FriendsView>) => storeFriends(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown): 'Friends'[] => (error ? ['Friends'] : []),
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Player', 'Gacha', 'Roster', 'Creature', 'Battle', 'Starter', 'Adventure', 'Journal', 'Almanac', 'Tower', 'Lobby', 'Duel', 'Friends'],
  endpoints: (build) => ({
    restoreSession: build.mutation<PlayerView | null, void>({
      async queryFn(_arg, queryApi) {
        const { player } = await refreshSession(queryApi)
        return { data: player ?? null }
      },
    }),
    register: build.mutation<AuthResponse, Credentials>({
      query: (body) => ({ url: 'auth/register', method: 'POST', headers: CSRF_HEADER, body }),
      onQueryStarted: (_arg, lifecycle) => startSession(lifecycle),
    }),
    login: build.mutation<AuthResponse, Credentials>({
      query: (body) => ({ url: 'auth/login', method: 'POST', headers: CSRF_HEADER, body }),
      onQueryStarted: (_arg, lifecycle) => startSession(lifecycle),
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: 'auth/logout', method: 'POST', headers: CSRF_HEADER }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => undefined)
        dispatch(signedOut())
        dispatch(api.util.resetApiState())
      },
    }),

    getPlayer: build.query<PlayerView, void>({ query: () => 'player', providesTags: ['Player'] }),
    saveLoadout: build.mutation<PlayerView, string[]>({
      query: (creatureIds) => ({ url: 'player/loadout', method: 'PUT', body: { creatureIds } }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getPlayer', undefined, result.data))
      },
    }),

    getStarter: build.query<StarterResponse, void>({ query: () => 'starter', providesTags: ['Starter'] }),
    chooseStarter: build.mutation<CreatureView, number>({
      query: (speciesId) => ({ url: 'starter', method: 'POST', body: { speciesId } }),
      invalidatesTags: ['Player', 'Roster'],
    }),

    getGacha: build.query<GachaState, void>({ query: () => 'gacha', providesTags: ['Gacha'] }),
    getOdds: build.query<OddsResponse, void>({ query: () => 'gacha/odds' }),
    draw: build.mutation<GachaState, DrawBody>({
      query: (body) => ({ url: 'gacha/draw', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player']),
    }),
    throwCharm: build.mutation<ThrowResult, ThrowBody>({
      query: (body) => ({ url: 'gacha/throw', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data.state))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player', 'Roster', 'Creature']),
    }),

    getRoster: build.query<RosterPage, RosterQuery>({
      query: (params) => ({
        url: 'roster',
        params: Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
      }),
      providesTags: ['Roster'],
    }),
    getCreature: build.query<CreatureView, string>({
      query: (id) => `roster/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Creature', id }],
    }),
    getTeam: build.query<TeamView, string[]>({
      query: (ids) => ({ url: 'roster/team', params: { ids: ids.join() } }),
      providesTags: ['Roster'],
    }),
    evolve: build.mutation<EvolveResult, { id: string; targetSpeciesId: number }>({
      query: ({ id, targetSpeciesId }) => ({ url: `roster/${id}/evolve`, method: 'POST', body: { targetSpeciesId } }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getCreature', result.data.creature.id, result.data.creature))
      },
      invalidatesTags: (_result, error, { id }) => (error ? [{ type: 'Creature', id }] : ['Player', 'Roster', 'Almanac']),
    }),
    starUp: build.mutation<CreatureView, string>({
      query: (id) => ({ url: `roster/${id}/star`, method: 'POST' }),
      onQueryStarted: (_arg, lifecycle) => storeCreature(lifecycle),
      invalidatesTags: ['Player', 'Roster'],
    }),
    upgradeSkill: build.mutation<CreatureView, { id: string; skillId: string }>({
      query: ({ id, skillId }) => ({ url: `roster/${id}/skill`, method: 'POST', body: { skillId } }),
      onQueryStarted: (_arg, lifecycle) => storeCreature(lifecycle),
      invalidatesTags: ['Player', 'Roster'],
    }),

    getActiveBattle: build.query<ActiveBattleResponse, void>({
      query: () => 'battles/active',
      providesTags: ['Battle'],
    }),
    startBattle: build.mutation<BattleStep, StartBattleBody>({
      query: (body) => ({ url: 'battles', method: 'POST', body }),
      // the server saves the team
      invalidatesTags: (_result, error) => (error ? ['Battle'] : ['Player']),
    }),
    battleAction: build.mutation<BattleStep, BattleActionBody & { battleId: string }>({
      query: ({ battleId, ...body }) => ({ url: `battles/${battleId}/actions`, method: 'POST', body }),
    }),
    forfeitBattle: build.mutation<BattleStep, string>({
      query: (battleId) => ({ url: `battles/${battleId}/forfeit`, method: 'POST' }),
    }),

    getAdventure: build.query<AdventureView, void>({ query: () => 'adventure', providesTags: ['Adventure'] }),
    startExpedition: build.mutation<AdventureStep, StartExpeditionBody>({
      query: (body) => ({ url: 'adventure/expeditions', method: 'POST', body }),
      ...afterTravel,
    }),
    moveExpedition: build.mutation<AdventureStep, { id: string; nodeId: string }>({
      query: ({ id, nodeId }) => ({ url: `adventure/expeditions/${id}/move`, method: 'POST', body: { nodeId } }),
      ...afterTravel,
    }),
    chooseOption: build.mutation<AdventureStep, { id: string; choiceId: string }>({
      query: ({ id, choiceId }) => ({ url: `adventure/expeditions/${id}/choose`, method: 'POST', body: { choiceId } }),
      ...afterTravel,
    }),
    leaveExpedition: build.mutation<AdventureStep, string>({
      query: (id) => ({ url: `adventure/expeditions/${id}/leave`, method: 'POST' }),
      ...afterTravel,
    }),

    // Progress moves everywhere, so always ask again
    getJournal: build.query<JournalView, void>({ query: () => 'journal', providesTags: ['Journal'], keepUnusedDataFor: 0 }),
    claimGoal: build.mutation<ClaimResult, string>({
      query: (goalId) => ({ url: 'journal/claim', method: 'POST', body: { goalId } }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getJournal', undefined, result.data.journal))
      },
      invalidatesTags: (_result, error) => (error ? ['Journal'] : ['Player', 'Gacha']),
    }),
    setTitle: build.mutation<JournalView, string | null>({
      query: (titleId) => ({ url: 'journal/title', method: 'PUT', body: { titleId } }),
      invalidatesTags: ['Player', 'Journal'],
    }),
    getAlmanac: build.query<AlmanacView, void>({ query: () => 'almanac', providesTags: ['Almanac'], keepUnusedDataFor: 0 }),
    getAlmanacPage: build.query<AlmanacPage, number>({ query: (speciesId) => `almanac/${speciesId}`, providesTags: ['Almanac'], keepUnusedDataFor: 0 }),
    claimMilestone: build.mutation<MilestoneResult, number>({
      query: (at) => ({ url: 'almanac/milestones', method: 'POST', body: { at } }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getAlmanac', undefined, result.data.almanac))
      },
      invalidatesTags: (_result, error) => (error ? ['Almanac'] : ['Player', 'Gacha']),
    }),

    getTower: build.query<TowerView, void>({ query: () => 'tower', providesTags: ['Tower'] }),
    getLeaderboard: build.query<LeaderboardView, void>({ query: () => 'tower/leaderboard', keepUnusedDataFor: 0 }),
    startTower: build.mutation<TowerStep, StartTowerBody>({
      query: (body) => ({ url: 'tower/runs', method: 'POST', body }),
      ...afterClimb,
    }),
    climbTower: build.mutation<TowerStep, string>({
      query: (id) => ({ url: `tower/runs/${id}/climb`, method: 'POST' }),
      ...afterClimb,
    }),
    chooseBoon: build.mutation<TowerStep, { id: string; boonId: string }>({
      query: ({ id, boonId }) => ({ url: `tower/runs/${id}/boon`, method: 'POST', body: { boonId } }),
      ...afterClimb,
    }),
    leaveTower: build.mutation<TowerStep, string>({
      query: (id) => ({ url: `tower/runs/${id}/leave`, method: 'POST' }),
      ...afterClimb,
    }),

    getLobby: build.query<DuelLobbyView, void>({ query: () => 'duels/lobby', providesTags: ['Lobby'] }),
    searchDuel: build.mutation<DuelLobbyView, DuelTeamBody>({ query: (body) => ({ url: 'duels/search', method: 'POST', body }), ...inLobby }),
    stopSearch: build.mutation<DuelLobbyView, void>({ query: () => ({ url: 'duels/search', method: 'DELETE' }), ...inLobby }),
    inviteToDuel: build.mutation<DuelLobbyView, InviteToDuelBody>({ query: (body) => ({ url: 'duels/invite', method: 'POST', body }), ...inLobby }),
    cancelInvite: build.mutation<DuelLobbyView, void>({ query: () => ({ url: 'duels/invite', method: 'DELETE' }), ...inLobby }),
    declineCall: build.mutation<DuelLobbyView, string>({ query: (id) => ({ url: `duels/calls/${id}`, method: 'DELETE' }), ...inLobby }),
    joinDuel: build.mutation<DuelLobbyView, JoinDuelBody>({ query: (body) => ({ url: 'duels/join', method: 'POST', body }), ...inLobby }),
    getCurrentDuel: build.query<CurrentDuelResponse, void>({ query: () => 'duels/current', providesTags: ['Duel'], keepUnusedDataFor: 0 }),
    duelAction: build.mutation<DuelStep, BattleActionBody & { duelId: string }>({
      query: ({ duelId, ...body }) => ({ url: `duels/${duelId}/actions`, method: 'POST', body }),
    }),
    forfeitDuel: build.mutation<DuelStep, string>({ query: (duelId) => ({ url: `duels/${duelId}/forfeit`, method: 'POST' }) }),

    getFriends: build.query<FriendsView, void>({ query: () => 'friends', providesTags: ['Friends'] }),
    addFriend: build.mutation<FriendsView, string>({ query: (username) => ({ url: 'friends', method: 'POST', body: { username } }), ...amongFriends }),
    acceptFriend: build.mutation<FriendsView, string>({ query: (id) => ({ url: `friends/${id}/accept`, method: 'POST' }), ...amongFriends }),
    removeFriend: build.mutation<FriendsView, string>({ query: (id) => ({ url: `friends/${id}`, method: 'DELETE' }), ...amongFriends }),
  }),
})

type Lifecycle<T> = {
  // upsert thunks accept any state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dispatch: ThunkDispatch<any, any, UnknownAction>
  queryFulfilled: PromiseLike<{ data: T }>
}

async function storeAdventure({ dispatch, queryFulfilled }: Lifecycle<AdventureStep>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getAdventure', undefined, result.data.adventure))
}

async function storeTower({ dispatch, queryFulfilled }: Lifecycle<TowerStep>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getTower', undefined, result.data.tower))
}

async function storeLobby({ dispatch, queryFulfilled }: Lifecycle<DuelLobbyView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getLobby', undefined, result.data))
}

async function storeFriends({ dispatch, queryFulfilled }: Lifecycle<FriendsView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getFriends', undefined, result.data))
}

async function startSession({ dispatch, queryFulfilled }: Lifecycle<AuthResponse>) {
  try {
    const { data } = await queryFulfilled
    dispatch(api.util.upsertQueryData('getPlayer', undefined, data.player))
    dispatch(signedIn(data.accessToken))
  } catch {
    // form shows the error
  }
}

async function storeCreature({ dispatch, queryFulfilled }: Lifecycle<CreatureView>) {
  try {
    const { data } = await queryFulfilled
    dispatch(api.util.upsertQueryData('getCreature', data.id, data))
  } catch {
    // caller shows the error
  }
}

export const {
  useRestoreSessionMutation, useRegisterMutation, useLoginMutation, useLogoutMutation,
  useGetPlayerQuery, useSaveLoadoutMutation, useGetStarterQuery, useChooseStarterMutation,
  useGetGachaQuery, useGetOddsQuery, useDrawMutation, useThrowCharmMutation,
  useGetRosterQuery, useGetCreatureQuery, useGetTeamQuery, useEvolveMutation, useStarUpMutation, useUpgradeSkillMutation,
  useGetActiveBattleQuery, useStartBattleMutation, useBattleActionMutation, useForfeitBattleMutation,
  useGetAdventureQuery, useStartExpeditionMutation, useMoveExpeditionMutation, useChooseOptionMutation, useLeaveExpeditionMutation,
  useGetJournalQuery, useClaimGoalMutation, useSetTitleMutation, useGetAlmanacQuery, useGetAlmanacPageQuery, useClaimMilestoneMutation,
  useGetTowerQuery, useGetLeaderboardQuery, useStartTowerMutation, useClimbTowerMutation, useChooseBoonMutation, useLeaveTowerMutation,
  useGetLobbyQuery, useSearchDuelMutation, useStopSearchMutation, useInviteToDuelMutation, useCancelInviteMutation, useDeclineCallMutation, useJoinDuelMutation,
  useGetCurrentDuelQuery, useDuelActionMutation, useForfeitDuelMutation,
  useGetFriendsQuery, useAddFriendMutation, useAcceptFriendMutation, useRemoveFriendMutation,
} = api
