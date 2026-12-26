import { Tooltip } from '../../../ui/Tooltip'
import { piecesOf, type Term } from './terms'
import './dossier.css'

// Hover, tap, or walk onto it with the keys
const Word = ({ term, word }: { term: Term; word: string }) => (
  <Tooltip tap tip={<><b>{term.name}</b><br />{term.text}</>}>
    <button type="button" className="roost-term">{word}</button>
  </Tooltip>
)

// Text of the game with its own words explained in place
export const Explained = ({ text }: { text: string }) => piecesOf(text).map((piece, index) => (typeof piece === 'string' ? piece : <Word key={index} {...piece} />))
export const explained = (text: string) => <Explained text={text} />
