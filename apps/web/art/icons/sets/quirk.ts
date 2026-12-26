import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(16)

// Megaphone with three loud lines
const ringleader = () => small().stamp(0, 2, [
  '        aa     ',
  '      aaab  #  ',
  '    aaaabb   # ',
  'ggaaaaaabb     ',
  'gGaaaaaabb ### ',
  'gGbbbbbbbb     ',
  'ggbbbbbbbb   # ',
  '  hh bbbcc  #  ',
  '  hh   bcc     ',
  '  hhh   cc     ',
  '   hh          ',
], { a: 'ember5', b: 'ember3', c: 'ember2', g: 'spark2', G: 'spark4', h: 'wood2', '#': 'spark5' })

// A flat hand: not past me
const bodyguard = () => small().stamp(1, 1, [
  '    aa aa    ',
  ' aa ab ab aa ',
  ' ab ab ab ab ',
  ' ab ab ab ab ',
  ' ab ab ab ab ',
  ' abaabaababb ',
  'aaaaaaaaaaab ',
  'abaaaaaaaaab ',
  'abaaaaaaaabb ',
  ' abaaaaaaab  ',
  ' cbbbbbbbbc  ',
  ' cCCCCCCCCc  ',
  ' cccccccccc  ',
], { a: 'frost5', b: 'frost3', c: 'tide1', C: 'tide3' })

// Red in the face, with steam from both ears
const hothead = () => small().stamp(0, 1, [
  ' ##         ## ',
  '#  #       #  #',
  '  ##  aaa  ##  ',
  '    aaaaaab    ',
  '   aaaaaaabb   ',
  '   k aaaa kb   ',
  '   ak aa kbb   ',
  '   aakaakabb   ',
  '   aaaaaaabb   ',
  '   aakkkkabb   ',
  '   akttttkbb   ',
  '    akkkkbb    ',
  '     bbbbb     ',
], { a: 'ember4', b: 'ember2', k: 'ember-', t: 'pearl5', '#': 'pearl4' })

// White flag, held rather high
const coward = () => small().stamp(1, 1, [
  ' gg           ',
  ' hh aaaa      ',
  ' haaaaaaa aab ',
  ' haaaaaaaaaab ',
  ' haaabbaaaaab ',
  ' habbbbbbaabb ',
  ' haaaabbbbbb  ',
  ' haaaaaa bb   ',
  ' hh  bbb      ',
  ' hh           ',
  ' hh           ',
  ' hh           ',
  ' hh           ',
], { a: 'pearl5', b: 'pearl3', h: 'wood3', g: 'spark4' })

// A sack that no longer closes
const hoarder = () => small().stamp(1, 1, [
  '    GG  G     ',
  '   GggGGgG    ',
  '    rrrrrr    ',
  '     aaab     ',
  '   aaaaaabb   ',
  '  aaaaaaaabb  ',
  ' aaaaGGaaaabb ',
  ' aaaGggGaaabb ',
  ' aaaGggGaaabb ',
  ' aaaaGGaaabbb ',
  ' abaaaaaaabbb ',
  '  bbbbbbbbbb  ',
  '   bbbbbbbb   ',
], { a: 'wood5', b: 'wood3', r: 'ember3', G: 'spark5', g: 'spark3' })

// Two cats, and one of them is the other
const copycat = () => small().stamp(0, 1, [
  '     b    b    ',
  '     bb  bb    ',
  '     bbbbbb    ',
  'a    a bbbb    ',
  'aa  aa k bk    ',
  'aaaaaaab bb    ',
  'aaaaaaaabbb    ',
  'akaakaaabb     ',
  'akaakaaab      ',
  'aaappaaa       ',
  'aakaakaa       ',
  ' aakkaa        ',
  '  aaaa         ',
], { a: 'gloom5', b: 'gloom3', k: 'gloom-', p: 'bloom5' })

export const quirk = { ringleader, bodyguard, hothead, coward, hoarder, copycat }
