import { useEffect, useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import type { Face } from './faces'
import { elementsOf, explain, isRight, makeQuiz, type Question } from './questions'

const VERDICTS = ['Well. Now you know where the wheel is.', 'That is a start. The sea is patient.', 'Not bad. You would get home.', 'Good. They will hate meeting you.', 'Nearly all of them. I am almost impressed.', 'All of them. I have nothing left to say, and that is rare.']

const Elements = ({ face }: { face: Face }) => <>{face.elements.map((element) => <img key={element} src={elementIcon(element)} alt="" width={24} height={24} />)}</>

export function Quiz({ onDone }: { onDone: () => void }) {
  const [questions, setQuestions] = useState<Question[]>(makeQuiz)
  const [at, setAt] = useState(0)
  const [chosen, setChosen] = useState<Face | null>(null)
  const [right, setRight] = useState(0)
  const next = useRef<HTMLDivElement>(null)
  const question = questions[at]

  useEffect(() => {
    if (chosen || !question) next.current?.querySelector<HTMLElement>('.btn-yellow')?.focus({ preventScroll: true })
  }, [chosen, question])

  function answer(face: Face) {
    if (!question || chosen) return
    const good = isRight(question, face)
    audio.play(good ? 'claim' : 'resist')
    setChosen(face)
    if (good) setRight((count) => count + 1)
  }
  function goOn() {
    setChosen(null)
    setAt((index) => index + 1)
  }
  function again() {
    setQuestions(makeQuiz())
    setAt(0)
    setRight(0)
  }

  if (!question) {
    return (
      <section ref={next} className="pixel panel quiz quiz-end" aria-label="Result" data-testid="quiz-end">
        <h2>{right} of {questions.length}</h2>
        <p>{VERDICTS[right]}</p>
        <div className="quiz-answers">
          <Button onClick={again} data-testid="quiz-again">Ask me again</Button>
          <Button weight="primary" onClick={onDone} data-testid="quiz-done">Now in a fight</Button>
        </div>
      </section>
    )
  }

  const { foe, options } = question
  const good = chosen !== null && isRight(question, chosen)
  return (
    <section ref={next} className="pixel panel quiz" aria-labelledby="quiz-title" data-testid="quiz">
      <p className="type-label">Question {at + 1} of {questions.length}</p>
      <div className="quiz-foe">
        <Familiar key={`${at}-${foe.form}`} form={foe.form} seed={`quiz-${at}`} react={chosen ? { kind: good ? 'hurt' : 'bored', key: at } : null} />
        <div>
          <h2 id="quiz-title">Who should face {foe.name}?</h2>
          <p className="quiz-kinds"><Elements face={foe} /> {elementsOf(foe)}</p>
        </div>
      </div>
      <div className="quiz-options" role="group" aria-label="Your choice">
        {options.map((face) => (
          <button
            key={face.form}
            type="button"
            className="slot quiz-option"
            aria-pressed={face === chosen}
            aria-disabled={chosen !== null || undefined}
            data-verdict={chosen ? (isRight(question, face) ? 'right' : face === chosen ? 'wrong' : undefined) : undefined}
            onClick={() => answer(face)}
            data-testid={`quiz-${face.form}`}
          >
            <Familiar form={face.form} seed={`option-${face.form}`} react={face === chosen ? { kind: good ? 'win' : 'lose', key: at } : null} />
            <strong>{face.name}</strong>
            <span><Elements face={face} /> {elementsOf(face)}</span>
            {chosen && isRight(question, face) && <Icon src={uiIcon('check')} className="quiz-tick" />}
          </button>
        ))}
      </div>
      <div className="quiz-foot">
        <p role="status">{chosen && <><b>{good ? 'Yes.' : 'Hm.'}</b> {explain(question, chosen)}</>}</p>
        {chosen && <Button weight="primary" onClick={goOn} data-testid="quiz-next">{at + 1 < questions.length ? 'Next' : 'How did I do?'}</Button>}
      </div>
    </section>
  )
}
