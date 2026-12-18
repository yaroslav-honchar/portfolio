import type { FeaturedCaseSlug } from '@/content'

const pre='<svg aria-hidden="true" viewBox="0 0 128 72" fill="#282338" shape-rendering="crispEdges">'
const star=(x:number,y:number,n=1)=>'<path transform="translate('+x+' '+y+') scale('+n+')" fill="#fffae4" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z"/>'
const end=star(14,18)+star(101,12,1.3)+star(21,51,.7)+star(107,48,.65)+'</svg>'
const pay=pre+'<path d="M33 15h59v3h3v4h3v34h-3v3H33v-3h-3V18h3Z"/><path fill="#fff1cd" d="M34 17h57v3h2v32h-2v2H34v-2h-2V20h2Z"/><path d="M32 23h61v8H32zM38 36h12v8H38zM38 47h18v2H38zm21 0h6v2h-6Z"/><path fill="#ffb237" d="M39 37h10v6H39Z"/><path d="M77 34h17v3h4v4h3v16h-4v4h-4v3H77v-3h-4v-4h-3V41h3v-4h4z"/><path fill="#83d796" d="M78 36h14v3h4v4h2v12h-3v4h-4v2H78v-3h-4v-4h-2V43h3v-4h3Z"/><path d="M77 47h3v3h3v2h2v-3h2v-3h3v-3h4v4h-3v3h-2v3h-3v3h-5v-3h-2v-2h-2Z"/>'+end
let bars=''

for(const sign of [-1,1])for(let i=0;i<5;i++){const h=[9,20,12,26,8][i]

bars+='<rect x="'+(62+sign*(25+5*i))+'" y="'+(34-h/2)+'" width="3" height="'+h+'"/>'}

const voice=pre+bars+'<path d="M57 9h14v3h4v4h2v22h-3v4h-4v3H58v-3h-4v-4h-3V16h2v-4h4Z"/><path fill="#fff2ce" d="M58 11h12v3h3v4h2v18h-3v4h-4v2h-9v-2h-3v-4h-3V18h2v-4h3Z"/><path fill="#ff8956" d="M53 28h20v7h-2v4h-4v2h-8v-2h-3v-4h-3Z"/><path d="M53 18h8v3h-8zm0 6h8v3h-8zm14-6h8v3h-8zm0 6h8v3h-8zM44 31h4v8h3v5h4v3h5v2h9v-2h5v-4h3v-6h3v-6h4v9h-3v6h-4v4h-5v3h-6v6h10v4H52v-4h10v-6h-6v-3h-5v-4h-4v-5h-3Z"/>'+end

// Pixel rows to paths: each character in `colors` is one fill, each run of it a rect `size` units tall.
const bitmap = (rows: string[], x: number, y: number, size: number, colors: Record<string, string>) =>
  Object.entries(colors)
    .map(([char, fill]) => {
      const runs = rows.flatMap((row, i) =>
        [...row.matchAll(new RegExp(char + '+', 'g'))].map((run) => 'M' + (x + run.index * size) + ' ' + (y + i * size) + 'h' + run[0].length * size + 'v' + size + 'h-' + run[0].length * size + 'Z'),
      )

      return '<path fill="' + fill + '" d="' + runs.join('') + '"/>'
    })
    .join('')

const bubble = '<path d="M27 10h48v3h3v3h3v28h-3v3h-3v3H42v3h-3v3h-3v3h-4v-9h-5v-3h-3v-3h-3V16h3v-3h3Z"/><path fill="#fff1cd" d="M29 12h44v3h3v3h3v24h-3v3h-3v3H40v3h-3v3h-3v-6h-5v-3h-3v-3h-3V18h3v-3h3Z"/>'

const latinA = ['..#..', '.#.#.', '#...#', '#...#', '#####', '#...#', '#...#']

const arabicAin = ['...###', '..#...', '..#...', '...###', '..#...', '.#....', '#.....', '#.....', '.#....', '..####']

const globe = [
  '.....#####.....',
  '...##ooooo##...',
  '..#ooolloooo#..',
  '.#ooolllloooo#.',
  '.#oolllllooll#.',
  '#ooooollloolll#',
  '#oooooolooolll#',
  '#oooooooooooll#',
  '#olloooooooooo#',
  '#olllooooooooo#',
  '.#ollloooooll#.',
  '.#oolloooolll#.',
  '..#oooooooll#..',
  '...##ooooo##...',
  '.....#####.....',
]

const localization =
  pre +
  bubble +
  bitmap(latinA, 31, 19, 3, { '#': '#282338' }) +
  bitmap(arabicAin, 53, 15, 3, { '#': '#ff8956' }) +
  bitmap(globe, 86, 30, 2, { '#': '#282338', o: '#80d1e4', l: '#83d796' }) +
  end

// r, y, g: the red, yellow and green zones of the dial; the needle points into the green.
const speedometer = [
  '......#########......',
  '....##rryyyyygg##....',
  '...#rrcccc#ccccgg#...',
  '..#rrccccccccccc#g#..',
  '.#rrc#cccccccccc#gg#.',
  '.#rrccccccccccc#cgg#.',
  '#rrccccccccccc#cccgg#',
  '#rrcccccccccc#ccccgg#',
  '#rrc#ccccccc#ccc#cgg#',
  '#rrcccccc###ccccccgg#',
  '#rrcccccc###ccccccgg#',
  '#####################',
]

const performance =
  pre +
  '<path d="M14 30h12v2H14zm-3 6h15v2H11zm3 6h12v2H14zM46 50h36v4H46z"/>' +
  bitmap(speedometer, 33, 14, 3, { '#': '#282338', c: '#fff1cd', r: '#f56637', y: '#ffb237', g: '#83d796' }) +
  end

export const projectArt: Record<FeaturedCaseSlug, string> = { 'payment-flow': pay, 'ai-note-taker': voice, localization, performance }
