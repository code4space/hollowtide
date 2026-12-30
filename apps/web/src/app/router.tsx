/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from 'react'
import type { RouteObject } from 'react-router-dom'
import { Loading } from './Loading'
import { NotFound } from './NotFound'
import { RootLayout } from './RootLayout'
import { RouteError } from './RouteError'

const AuthPage = lazy(() => import('../features/auth/AuthPage'))
const StarterPage = lazy(() => import('../features/starter/StarterPage'))
const CovePage = lazy(() => import('../features/cove/CovePage'))
const HubPage = lazy(() => import('../features/hub/HubPage'))
const GachaPage = lazy(() => import('../features/gacha/GachaPage'))
const CollectionPage = lazy(() => import('../features/roster/CollectionPage'))
const CreaturePage = lazy(() => import('../features/roster/CreaturePage'))
const PracticePage = lazy(() => import('../features/practice/PracticePage'))
const PreparePage = lazy(() => import('../features/battle/PreparePage'))
const BattlePage = lazy(() => import('../features/battle/BattlePage'))
const AdventurePage = lazy(() => import('../features/adventure/AdventurePage'))
const JournalPage = lazy(() => import('../features/journal/JournalPage'))
const AlmanacPage = lazy(() => import('../features/almanac/AlmanacPage'))
const TowerPage = lazy(() => import('../features/tower/TowerPage'))
const DeepPage = lazy(() => import('../features/deep/DeepPage'))
const SleeperPage = lazy(() => import('../features/deep/SleeperPage'))
const MillPage = lazy(() => import('../features/mill/MillPage'))
const DuelPage = lazy(() => import('../features/duel/DuelPage'))
const DuelBattlePage = lazy(() => import('../features/duel/DuelBattlePage'))
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'))
const OfficePage = lazy(() => import('../features/admin/OfficePage'))

export const routes: RouteObject[] = [
  // Apart from the game, with its own session
  { path: '/admin/*', element: <Suspense fallback={<Loading />}><OfficePage /></Suspense>, errorElement: <RouteError /> },
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <AuthPage /> },
      { path: '/', element: <HubPage /> },
      { path: '/cove', element: <CovePage /> },
      { path: '/starter', element: <StarterPage /> },
      { path: '/encounter', element: <GachaPage /> },
      { path: '/collection', element: <CollectionPage /> },
      { path: '/collection/:id', element: <CreaturePage /> },
      { path: '/practice', element: <PracticePage /> },
      { path: '/practice/evolution', element: <PracticePage lesson="evolution" /> },
      { path: '/practice/catching', element: <PracticePage lesson="catching" /> },
      { path: '/practice/:id', element: <PracticePage /> },
      { path: '/prepare', element: <PreparePage /> },
      { path: '/battle', element: <BattlePage /> },
      { path: '/adventure', element: <AdventurePage /> },
      { path: '/journal', element: <JournalPage /> },
      { path: '/almanac', element: <AlmanacPage /> },
      { path: '/almanac/:id', element: <AlmanacPage /> },
      { path: '/tower', element: <TowerPage /> },
      { path: '/deep', element: <DeepPage /> },
      { path: '/deep/:id', element: <SleeperPage /> },
      { path: '/mill', element: <MillPage /> },
      { path: '/duel', element: <DuelPage /> },
      { path: '/duel/battle', element: <DuelBattlePage /> },
      { path: '/settings', element: <SettingsPage /> },
      ...(import.meta.env.DEV ? [{ path: '/dev/gallery', lazy: async () => ({ Component: (await import('../ui/gallery/Gallery')).default }) }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
]
