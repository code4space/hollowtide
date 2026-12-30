import { useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { Navigate, Route, Routes } from 'react-router-dom'
import { statusOf } from '../../api/errors'
import { Loading } from '../../app/Loading'
import { audio } from '../../audio/AudioManager'
import { ErrorState } from '../../ui/states'
import { Toasts } from '../../ui/Toasts'
import { loadSettings, toMix } from '../settings/settingsSlice'
import { useGetSelfQuery } from './api/officeApi'
import { Self, useMay } from './api/self'
import { createOfficeStore } from './api/store'
import { AuditPage } from './audit/AuditPage'
import { OverviewPage } from './overview/OverviewPage'
import { PlayerPage } from './player/PlayerPage'
import { PlayersPage } from './players/PlayersPage'
import { Setup } from './shell/Setup'
import { Shell } from './shell/Shell'
import { SignIn } from './shell/SignIn'
import { StaffPage } from './staff/StaffPage'
import './admin.css'

function Rooms() {
  const may = useMay()
  return (
    <Shell>
      <Routes>
        <Route index element={<OverviewPage />} />
        <Route path="players" element={<PlayersPage />} />
        <Route path="players/:id/:tab?" element={<PlayerPage />} />
        <Route path="audit" element={<AuditPage />} />
        {may('staff.manage') && <Route path="staff" element={<StaffPage />} />}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  )
}

function Door() {
  const { data: self, error, isLoading, refetch } = useGetSelfQuery()
  if (isLoading) return <Loading />
  if (error && statusOf(error) !== 401) return <div className="adm-door"><ErrorState error={error} onRetry={refetch} /></div>
  if (error || !self) return <SignIn />
  return <Self value={self}><Rooms /></Self>
}

export default function OfficePage() {
  const [store] = useState(createOfficeStore)
  // Work is quiet
  useEffect(() => {
    audio.configure({ ...toMix(loadSettings()), muted: true })
    return () => audio.configure(toMix(loadSettings()))
  }, [])

  return (
    <Provider store={store}>
      <title>Harbour Office</title>
      <div className="adm">
        <Routes>
          <Route path="setup" element={<Setup />} />
          <Route path="*" element={<Door />} />
        </Routes>
        <Toasts />
      </div>
    </Provider>
  )
}
