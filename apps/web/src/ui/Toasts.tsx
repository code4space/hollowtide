import { useSyncExternalStore } from 'react'
import { dismissToast, toastStore } from './toast'
import { Icon } from './Icon'
import './toast.css'

export function Toasts() {
  const notes = useSyncExternalStore(toastStore.subscribe, toastStore.read)
  return (
    <div className="toasts" role="status">
      {notes.map(({ id, text, icon, tone }) => (
        <button key={id} type="button" tabIndex={-1} className="toast" data-tone={tone} onClick={() => dismissToast(id)}>
          {icon && <Icon src={icon} />}
          {text}
        </button>
      ))}
    </div>
  )
}
