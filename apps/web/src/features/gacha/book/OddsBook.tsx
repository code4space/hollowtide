import { Modal } from '../../../ui/Modal'
import { TabPanel, Tabs } from '../../../ui/Tabs'
import { CharmOdds } from './CharmOdds'
import { Visitors } from './Visitors'
import { WhoComes } from './WhoComes'
import './book.css'

export type Chapter = 'who' | 'charms' | 'visitors'
const CHAPTERS = [{ id: 'who', label: 'Who comes' }, { id: 'charms', label: 'Charms' }, { id: 'visitors', label: 'Visitors' }] as const

interface Props { chapter: Chapter; onTurn: (chapter: Chapter) => void; onClose: () => void }

export function OddsBook({ chapter, onTurn, onClose }: Props) {
  return (
    <Modal title="The book of the glade" width="wide" onClose={onClose} testId="odds-sheet">
      <Tabs name="glade-book" label="Chapters" items={CHAPTERS} open={chapter} onOpen={onTurn} />
      <TabPanel name="glade-book" open={chapter} className="glade-book">
        {chapter === 'who' && <WhoComes />}
        {chapter === 'charms' && <CharmOdds />}
        {chapter === 'visitors' && <Visitors />}
      </TabPanel>
    </Modal>
  )
}
