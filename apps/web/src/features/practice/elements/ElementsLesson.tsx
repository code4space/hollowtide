import { useState } from 'react'
import { Screen } from '../../../ui/Screen'
import { ErrorAlert } from '../../../ui/states'
import { Tabs, TabPanel } from '../../../ui/Tabs'
import { ResumeBattle } from '../../battle/ResumeBattle'
import { isFighting, useLesson } from '../useLesson'
import { ElementSchool } from './ElementSchool'
import { Quiz } from './Quiz'

const PARTS = [{ id: 'wheel', label: 'The wheel' }, { id: 'quiz', label: 'Ask me' }] as const
type Part = (typeof PARTS)[number]['id']

export function ElementsLesson() {
  const [part, setPart] = useState<Part>('wheel')
  const { begin, error } = useLesson()
  return (
    <Screen title="Ten Elements" back="/practice" testId="screen-elements" scene="battle/drybell" track="cove">
      {isFighting(error) ? <ResumeBattle mode="practice" /> : <ErrorAlert error={error} />}
      <div className="school-page">
        <Tabs name="school" label="Ten elements" items={PARTS} open={part} onOpen={setPart} />
        <TabPanel name="school" open={part}>
          {part === 'wheel'
            ? <div className="pixel panel"><p className="school-hint">Tap an element. Gold runs to those it beats, red comes from those it fears.</p><ElementSchool /></div>
            : <Quiz onDone={() => void begin({ id: 'elements', battle: true })} />}
        </TabPanel>
      </div>
    </Screen>
  )
}
