import { createApi } from '@reduxjs/toolkit/query/react'
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit'
import { baseQuery, CSRF_HEADER, refreshSession } from './client'
import type {
  AccountView, ActiveBattleResponse, AdventureStep, AdventureView, AlmanacPage, AlmanacView, ApproachBody, AuthResponse, BattleActionBody, BattleStep, CallBody, CallResult, CaptainSheet, CareBody, CareResult, ClaimResult, CommandsBody, CompanionView, CoveView, CreatureView, Credentials, CurrentDuelResponse,
  DeepView, DrawBody, DryRunBody, DryRunView, DuelLobbyView, DuelStep, DuelTeamBody, Element, EvolveResult, FamilyView, FlagBody, ForecastQuery, FriendsView, GachaState, GuideView, InviteToDuelBody, JoinDuelBody, JournalView, LandmarkResult, LeaderboardView, LensBody, LineupsView, LookAroundResult, LookBody, MateBody, MillView, MilestoneResult, OddsResponse, OfferBody, OfferResult,
  PlaceBody, PlayerView, PracticeBoard, PracticeId, PracticeResult, ReadBody, ReadResult, Rehearsal, Role, RosterPage, RosterSort, ScoutRule, SaveLineupBody, ScoutView, SearchResult, ShadowBody, ShiftForecast, ShiftResult, SortWay, StartBattleBody, StarterResponse, StartExpeditionBody, StartShiftBody, StartSleeperBody, StartTowerBody, SuggestionView, SwapBody, TalentId,
  Tier, TowerStep, TowerView, TrialBody, VisitorsPage, ChangePasswordBody, NewAccountResponse, PasswordBody, RecoverBody, RecoveryCodesResponse,
} from '@hollowtide/contracts'
import { codesIssued, signedIn, signedOut } from './session'

export interface RosterQuery {
  // Only these, with commas
  ids?: string
  page: number
  sort: RosterSort
  way?: SortWay
  role?: Role
  element?: Element
  search?: string
  // Only driftkin that could evolve now
  ready?: boolean
  tier?: Tier
  talent?: TalentId
  // Only those who hit the foes hard, or do the team good
  strong?: boolean
  fits?: boolean
  team?: string
  foes?: string
  rule?: ScoutRule
}
export interface Outlook { foes?: string; rule?: ScoutRule; level?: number }
export interface ScoutQuery extends Outlook { team?: string; looks?: string }

const filled = (params: object) => Object.fromEntries(Object.entries(params).filter(([, value]) => value))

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

const afterBonding = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<CompanionView>) => storeCompanion(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown, { id }: { id: string }): ({ type: 'Bond'; id: string } | 'Roster' | 'Cove' | 'Player')[] =>
    (error ? [{ type: 'Bond', id }] : ['Roster', 'Cove', 'Player']),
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

const atTheHollows = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<GachaState>) => storeGacha(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown): 'Gacha'[] => (error ? ['Gacha'] : []),
}

const atTheMill = {
  onQueryStarted: (_arg: unknown, lifecycle: Lifecycle<MillView>) => storeMill(lifecycle),
  invalidatesTags: (_result: unknown, error: unknown): ('Mill' | 'Player' | 'Roster' | 'Creature')[] => (error ? ['Mill'] : ['Player', 'Roster', 'Creature']),
}

// What is kept is the same for every fight ahead
const onTheShelf = {
  async onQueryStarted(_arg: unknown, { dispatch, getState, queryFulfilled }: Lifecycle<LineupsView['saved']> & { getState: () => unknown }) {
    const result = await Promise.resolve(queryFulfilled).catch(() => null)
    if (!result) return
    for (const { endpointName, originalArgs } of api.util.selectInvalidatedBy(getState() as Parameters<typeof api.util.selectInvalidatedBy>[0], ['Lineups'])) {
      if (endpointName === 'getLineups') dispatch(api.util.updateQueryData('getLineups', originalArgs as Outlook, (view) => { view.saved = result.data }))
    }
  },
  invalidatesTags: (_result: unknown, error: unknown): 'Lineups'[] => (error ? ['Lineups'] : []),
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Player', 'Gacha', 'Roster', 'Creature', 'Battle', 'Starter', 'Adventure', 'Journal', 'Almanac', 'Tower', 'Lobby', 'Duel', 'Friends', 'Bond', 'Cove', 'Guide', 'Captain', 'Practice', 'Deep', 'Lineups', 'Mill', 'Account'],
  endpoints: (build) => ({
    restoreSession: build.mutation<PlayerView | null, void>({
      async queryFn(_arg, queryApi) {
        const { player } = await refreshSession(queryApi)
        return { data: player ?? null }
      },
    }),
    register: build.mutation<NewAccountResponse, Credentials>({
      query: (body) => ({ url: 'auth/register', method: 'POST', headers: CSRF_HEADER, body }),
      async onQueryStarted(_arg, lifecycle) {
        const result = await Promise.resolve(lifecycle.queryFulfilled).catch(() => null)
        // Before the harbour opens, or it would be seen first
        if (result) lifecycle.dispatch(codesIssued(result.data.recoveryCodes))
        await startSession(lifecycle)
      },
    }),
    recover: build.mutation<AuthResponse, RecoverBody>({
      query: (body) => ({ url: 'auth/recover', method: 'POST', headers: CSRF_HEADER, body }),
      onQueryStarted: (_arg, lifecycle) => startSession(lifecycle),
    }),
    getAccount: build.query<AccountView, void>({ query: () => 'account', providesTags: ['Account'] }),
    changePassword: build.mutation<AuthResponse, ChangePasswordBody>({
      query: (body) => ({ url: 'account/password', method: 'POST', body }),
      onQueryStarted: (_arg, lifecycle) => startSession(lifecycle),
    }),
    leaveElsewhere: build.mutation<AuthResponse, void>({
      query: () => ({ url: 'account/elsewhere', method: 'POST' }),
      onQueryStarted: (_arg, lifecycle) => startSession(lifecycle),
    }),
    renewCodes: build.mutation<RecoveryCodesResponse, PasswordBody>({
      query: (body) => ({ url: 'account/codes', method: 'POST', body }),
      invalidatesTags: ['Account'],
    }),
    codesSaved: build.mutation<AccountView, void>({
      query: () => ({ url: 'account/codes/saved', method: 'POST' }),
      invalidatesTags: ['Account'],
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
    getVisitors: build.query<VisitorsPage, number>({ query: (page) => ({ url: 'gacha/visitors', params: { page } }), keepUnusedDataFor: 0 }),
    draw: build.mutation<GachaState, DrawBody>({
      query: (body) => ({ url: 'gacha/draw', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player']),
    }),
    // Spends the bait and answers with the rings
    approach: build.mutation<GachaState, ApproachBody>({
      query: (body) => ({ url: 'gacha/approach', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player']),
    }),
    offer: build.mutation<OfferResult, OfferBody>({
      query: (body) => ({ url: 'gacha/offer', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data.state))
      },
      // The visit asks for the rest, once the answer was heard
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : []),
    }),
    goToPlace: build.mutation<GachaState, PlaceBody>({ query: (body) => ({ url: 'gacha/place', method: 'POST', body }), ...atTheHollows }),
    pointLens: build.mutation<GachaState, LensBody>({ query: (body) => ({ url: 'gacha/lens', method: 'POST', body }), ...atTheHollows }),
    callShadow: build.mutation<GachaState, ShadowBody>({ query: (body) => ({ url: 'gacha/shadow', method: 'POST', body }), ...atTheHollows }),
    lookAround: build.mutation<LookAroundResult, void>({
      query: () => ({ url: 'gacha/look', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data.state))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player']),
    }),
    // One guest for each request, so it can stop at any time
    callOnce: build.mutation<CallResult, CallBody>({
      query: (body) => ({ url: 'gacha/call', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data.state))
      },
      invalidatesTags: (_result, error) => (error ? ['Gacha'] : ['Player', 'Roster', 'Creature', 'Almanac']),
    }),

    getCaptain: build.query<CaptainSheet, void>({ query: () => 'captain', providesTags: ['Captain'], keepUnusedDataFor: 0 }),
    saveCommands: build.mutation<CaptainSheet, CommandsBody>({
      query: (body) => ({ url: 'captain', method: 'PUT', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getCaptain', undefined, result.data))
      },
      invalidatesTags: (_result, error) => (error ? ['Captain'] : []),
    }),

    getRehearsal: build.query<Rehearsal, { id: string; skill?: string }>({ query: ({ id, skill }) => ({ url: `roster/${id}/rehearsal`, params: skill ? { skill } : undefined }) }),
    getPractice: build.query<PracticeBoard, void>({ query: () => 'practice', providesTags: ['Practice'], keepUnusedDataFor: 0 }),
    startPractice: build.mutation<BattleStep, PracticeId>({
      query: (id) => ({ url: `practice/${id}/start`, method: 'POST' }),
      invalidatesTags: (_result, error) => (error ? ['Battle'] : []),
    }),
    finishPractice: build.mutation<PracticeResult, PracticeId>({
      query: (id) => ({ url: `practice/${id}/finish`, method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getPractice', undefined, result.data.board))
      },
      invalidatesTags: ['Player'],
    }),

    getRoster: build.query<RosterPage, RosterQuery>({
      query: (params) => ({ url: 'roster', params: filled(params) }),
      providesTags: ['Roster'],
    }),
    getCreature: build.query<CreatureView, string>({
      query: (id) => `roster/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Creature', id }],
    }),
    getFamily: build.query<FamilyView, string>({
      query: (id) => `roster/${encodeURIComponent(id)}/family`,
      providesTags: (_result, _error, id) => [{ type: 'Creature', id }],
      keepUnusedDataFor: 0,
    }),
    getScout: build.query<ScoutView, ScoutQuery>({
      query: (params) => ({ url: 'roster/scout', params: filled(params) }),
      providesTags: ['Roster'],
    }),
    getSuggestion: build.query<SuggestionView, Outlook & { without?: string }>({
      query: (params) => ({ url: 'roster/suggestion', params: filled(params) }),
      providesTags: ['Roster'],
    }),
    evolve: build.mutation<EvolveResult, { id: string; targetSpeciesId: number }>({
      query: ({ id, targetSpeciesId }) => ({ url: `roster/${id}/evolve`, method: 'POST', body: { targetSpeciesId } }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getCreature', result.data.creature.id, result.data.creature))
      },
      invalidatesTags: (_result, error, { id }) => (error ? [{ type: 'Creature', id }] : ['Player', 'Roster', 'Creature', 'Almanac']),
    }),
    starUp: build.mutation<CreatureView, string>({
      query: (id) => ({ url: `roster/${id}/star`, method: 'POST' }),
      onQueryStarted: (_arg, lifecycle) => storeCreature(lifecycle),
      invalidatesTags: ['Player', 'Roster'],
    }),
    upgradeSkill: build.mutation<CreatureView, { id: string; skillId: string }>({
      query: ({ id, skillId }) => ({ url: `roster/${id}/skill`, method: 'POST', body: { skillId } }),
      onQueryStarted: (_arg, lifecycle) => storeCreature(lifecycle),
      // The whole family shares its echoes
      invalidatesTags: ['Player', 'Roster', 'Creature'],
    }),

    startTrial: build.mutation<BattleStep, TrialBody & { id: string }>({
      query: ({ id, ...body }) => ({ url: `roster/${id}/trial`, method: 'POST', body }),
      invalidatesTags: (_result, error, { id }) => (error ? ['Battle', { type: 'Creature', id }] : [{ type: 'Creature', id }]),
    }),
    readBook: build.mutation<ReadResult, ReadBody & { id: string }>({
      query: ({ id, ...body }) => ({ url: `roster/${id}/read`, method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getCreature', result.data.creature.id, result.data.creature))
      },
      invalidatesTags: (_result, error, { id }) => (error ? [{ type: 'Creature', id }] : ['Player', 'Roster', 'Mill']),
    }),

    getLineups: build.query<LineupsView, Outlook>({
      query: (params) => ({ url: 'roster/lineups', params: filled(params) }),
      providesTags: ['Lineups', 'Roster'],
    }),
    saveLineup: build.mutation<LineupsView['saved'], SaveLineupBody & { slot: number }>({
      query: ({ slot, ...body }) => ({ url: `roster/saved-lineups/${slot}`, method: 'PUT', body }), ...onTheShelf,
    }),
    forgetLineup: build.mutation<LineupsView['saved'], number>({
      query: (slot) => ({ url: `roster/saved-lineups/${slot}`, method: 'DELETE' }), ...onTheShelf,
    }),
    // Changes nothing, it only takes a moment
    dryRun: build.mutation<DryRunView, DryRunBody>({ query: (body) => ({ url: 'roster/dry-run', method: 'POST', body }) }),

    getMill: build.query<MillView, void>({ query: () => 'mill', providesTags: ['Mill'], keepUnusedDataFor: 0 }),
    getForecast: build.query<ShiftForecast[], ForecastQuery>({ query: (params) => ({ url: 'mill/forecast', params }), providesTags: ['Mill', 'Roster'] }),
    startShift: build.mutation<MillView, StartShiftBody>({ query: (body) => ({ url: 'mill/shifts', method: 'POST', body }), ...atTheMill }),
    raiseMill: build.mutation<MillView, void>({ query: () => ({ url: 'mill/upgrade', method: 'POST' }), ...atTheMill }),
    // Also before the shift is over
    bringHome: build.mutation<ShiftResult, string>({
      query: (id) => ({ url: `mill/shifts/${id}/home`, method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (!result) return
        dispatch(api.util.upsertQueryData('getMill', undefined, result.data.mill))
        dispatch(api.util.upsertQueryData('getCreature', result.data.creature.id, result.data.creature))
      },
      invalidatesTags: (_result, error) => (error ? ['Mill'] : ['Player', 'Roster', 'Creature']),
    }),

    getCompanion: build.query<CompanionView, string>({
      query: (id) => `roster/${encodeURIComponent(id)}/bond`,
      providesTags: (_result, _error, id) => [{ type: 'Bond', id }],
      // Moods and wishes move with the clock
      keepUnusedDataFor: 0,
    }),
    care: build.mutation<CareResult, CareBody & { id: string }>({
      query: ({ id, ...body }) => ({ url: `roster/${id}/care`, method: 'POST', body }),
      onQueryStarted: (_arg, lifecycle) => storeCare(lifecycle),
      invalidatesTags: (result, error, { id }) => (error ? [{ type: 'Bond', id }, 'Player'] : ['Player', 'Roster', 'Cove', ...(result?.rankUp ? ['Creature' as const] : [])]),
    }),
    wear: build.mutation<CompanionView, LookBody & { id: string }>({
      query: ({ id, ...body }) => ({ url: `roster/${id}/look`, method: 'PUT', body }), ...afterBonding,
    }),
    watchScene: build.mutation<CompanionView, { id: string; sceneId: string }>({
      query: ({ id, sceneId }) => ({ url: `roster/${id}/scenes`, method: 'POST', body: { sceneId } }), ...afterBonding,
    }),
    finishErrand: build.mutation<CompanionView, { id: string }>({ query: ({ id }) => ({ url: `roster/${id}/errand`, method: 'POST' }), ...afterBonding }),

    getGuide: build.query<GuideView, void>({ query: () => 'guide', providesTags: ['Guide', 'Player'], keepUnusedDataFor: 0 }),
    lookAtLandmark: build.mutation<LandmarkResult, string>({
      query: (landmarkId) => ({ url: 'guide/landmarks', method: 'POST', body: { landmarkId } }),
      invalidatesTags: ['Player', 'Guide'],
    }),
    getCove: build.query<CoveView, void>({ query: () => 'cove', providesTags: ['Cove'], keepUnusedDataFor: 0 }),
    searchSpot: build.mutation<SearchResult, string>({
      query: (spotId) => ({ url: `cove/spots/${spotId}`, method: 'POST' }),
      onQueryStarted: (_arg, lifecycle) => storeSearch(lifecycle),
      invalidatesTags: (_result, error) => (error ? ['Cove'] : ['Player']),
    }),
    swapTreats: build.mutation<CoveView, SwapBody>({
      query: (body) => ({ url: 'cove/swaps', method: 'POST', body }),
      onQueryStarted: (_arg, lifecycle) => storeCove(lifecycle),
      invalidatesTags: (_result, error) => (error ? ['Cove'] : ['Player']),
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
    // One decision for whoever is up
    leadBattle: build.mutation<BattleStep, MateBody & { battleId: string }>({
      query: ({ battleId, ...body }) => ({ url: `battles/${battleId}/mate`, method: 'POST', body }),
    }),
    forfeitBattle: build.mutation<BattleStep, string>({
      query: (battleId) => ({ url: `battles/${battleId}/forfeit`, method: 'POST' }),
    }),

    getAdventure: build.query<AdventureView, void>({ query: () => 'adventure', providesTags: ['Adventure'] }),
    startExpedition: build.mutation<AdventureStep, StartExpeditionBody>({
      query: (body) => ({ url: 'adventure/expeditions', method: 'POST', body }),
      ...afterTravel,
    }),
    joinExpedition: build.mutation<AdventureStep, { id: string; creatureId: string }>({
      query: ({ id, creatureId }) => ({ url: `adventure/expeditions/${id}/join`, method: 'POST', body: { creatureId } }),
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
      // A goal may bring a Familiar
      invalidatesTags: (_result, error) => (error ? ['Journal'] : ['Player', 'Gacha', 'Roster']),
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

    getDeep: build.query<DeepView, void>({ query: () => 'deep', providesTags: ['Deep'] }),
    startSleeper: build.mutation<BattleStep, StartSleeperBody>({
      query: (body) => ({ url: 'deep/fights', method: 'POST', body }),
      // the server saves the team
      invalidatesTags: (_result, error) => (error ? ['Battle', 'Deep'] : ['Player']),
    }),
    flyFlag: build.mutation<DeepView, FlagBody>({
      query: (body) => ({ url: 'deep/flag', method: 'PUT', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null)
        if (result) dispatch(api.util.upsertQueryData('getDeep', undefined, result.data))
      },
      invalidatesTags: (_result, error) => (error ? ['Deep'] : ['Player', 'Lobby', 'Friends']),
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

type Overview = 'getAdventure' | 'getTower' | 'getLobby' | 'getFriends'

// An older answer still on its way must not win
async function keep(dispatch: Lifecycle<unknown>['dispatch'], overview: Overview, write: () => unknown) {
  const older = dispatch(api.util.getRunningQueryThunk(overview, undefined))
  write()
  if (!older) return
  await older
  write()
}

async function storeAdventure({ dispatch, queryFulfilled }: Lifecycle<AdventureStep>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) await keep(dispatch, 'getAdventure', () => dispatch(api.util.upsertQueryData('getAdventure', undefined, result.data.adventure)))
}

async function storeTower({ dispatch, queryFulfilled }: Lifecycle<TowerStep>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) await keep(dispatch, 'getTower', () => dispatch(api.util.upsertQueryData('getTower', undefined, result.data.tower)))
}

async function storeLobby({ dispatch, queryFulfilled }: Lifecycle<DuelLobbyView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) await keep(dispatch, 'getLobby', () => dispatch(api.util.upsertQueryData('getLobby', undefined, result.data)))
}

async function storeFriends({ dispatch, queryFulfilled }: Lifecycle<FriendsView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) await keep(dispatch, 'getFriends', () => dispatch(api.util.upsertQueryData('getFriends', undefined, result.data)))
}

function keepCompanion(dispatch: Lifecycle<unknown>['dispatch'], companion: CompanionView) {
  dispatch(api.util.upsertQueryData('getCompanion', companion.creature.id, companion))
  dispatch(api.util.upsertQueryData('getCreature', companion.creature.id, companion.creature))
}
async function storeCompanion({ dispatch, queryFulfilled }: Lifecycle<CompanionView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) keepCompanion(dispatch, result.data)
}
async function storeCare({ dispatch, queryFulfilled }: Lifecycle<CareResult>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) keepCompanion(dispatch, result.data.companion)
}
async function storeCove({ dispatch, queryFulfilled }: Lifecycle<CoveView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getCove', undefined, result.data))
}
async function storeSearch({ dispatch, queryFulfilled }: Lifecycle<SearchResult>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getCove', undefined, result.data.cove))
}

async function storeGacha({ dispatch, queryFulfilled }: Lifecycle<GachaState>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getGacha', undefined, result.data))
}
async function storeMill({ dispatch, queryFulfilled }: Lifecycle<MillView>) {
  const result = await Promise.resolve(queryFulfilled).catch(() => null)
  if (result) dispatch(api.util.upsertQueryData('getMill', undefined, result.data))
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
  useRestoreSessionMutation, useRegisterMutation, useLoginMutation, useLogoutMutation, useRecoverMutation,
  useGetAccountQuery, useChangePasswordMutation, useLeaveElsewhereMutation, useRenewCodesMutation, useCodesSavedMutation,
  useGetPlayerQuery, useSaveLoadoutMutation, useGetCaptainQuery, useSaveCommandsMutation, useGetStarterQuery, useChooseStarterMutation,
  useGetGachaQuery, useGetOddsQuery, useGetVisitorsQuery, useGoToPlaceMutation, usePointLensMutation, useCallShadowMutation, useLookAroundMutation, useCallOnceMutation,
  useStartTrialMutation, useReadBookMutation, useGetLineupsQuery, useSaveLineupMutation, useForgetLineupMutation, useDryRunMutation,
  useGetMillQuery, useGetForecastQuery, useStartShiftMutation, useRaiseMillMutation, useBringHomeMutation, useLeadBattleMutation,
  useGetRosterQuery, useGetCreatureQuery, useGetFamilyQuery, useGetScoutQuery, useEvolveMutation, useStarUpMutation, useUpgradeSkillMutation,
  useGetRehearsalQuery, useGetCompanionQuery, useCareMutation, useWearMutation, useWatchSceneMutation, useFinishErrandMutation,
  useGetPracticeQuery, useStartPracticeMutation, useFinishPracticeMutation,
  useGetGuideQuery, useLookAtLandmarkMutation, useGetCoveQuery, useSearchSpotMutation, useSwapTreatsMutation,
  useGetActiveBattleQuery, useStartBattleMutation, useBattleActionMutation, useForfeitBattleMutation,
  useGetAdventureQuery, useStartExpeditionMutation, useJoinExpeditionMutation, useMoveExpeditionMutation, useChooseOptionMutation, useLeaveExpeditionMutation,
  useGetJournalQuery, useClaimGoalMutation, useSetTitleMutation, useGetAlmanacQuery, useGetAlmanacPageQuery, useClaimMilestoneMutation,
  useGetDeepQuery, useStartSleeperMutation, useFlyFlagMutation,
  useGetTowerQuery, useGetLeaderboardQuery, useStartTowerMutation, useClimbTowerMutation, useChooseBoonMutation, useLeaveTowerMutation,
  useGetLobbyQuery, useSearchDuelMutation, useStopSearchMutation, useInviteToDuelMutation, useCancelInviteMutation, useDeclineCallMutation, useJoinDuelMutation,
  useGetCurrentDuelQuery, useDuelActionMutation, useForfeitDuelMutation,
  useGetFriendsQuery, useAddFriendMutation, useAcceptFriendMutation, useRemoveFriendMutation,
} = api
