import type { DragEvent } from 'react'

const KIND = 'application/x-familiar'
export interface Dragged { id: string; twin?: string }

export function dragOut(event: DragEvent, dragged: Dragged) {
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData(KIND, JSON.stringify(dragged))
}

// Null when something else was dropped
export function draggedInto(event: DragEvent): Dragged | null {
  event.preventDefault()
  const data = event.dataTransfer.getData(KIND)
  return data ? (JSON.parse(data) as Dragged) : null
}
