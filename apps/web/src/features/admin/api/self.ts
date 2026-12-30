import { createContext, useContext } from 'react'
import type { AdminSelf, Permission } from '@hollowtide/contracts/admin'

export const Self = createContext<AdminSelf | null>(null)
export function useSelf(): AdminSelf {
  const self = useContext(Self)
  if (!self) throw new Error('Nobody is signed in')
  return self
}
// Only hides what the server would refuse anyway
export const useMay = () => {
  const { permissions } = useSelf()
  return (permission: Permission) => permissions.includes(permission)
}
