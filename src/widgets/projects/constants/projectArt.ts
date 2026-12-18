const pre='<svg aria-hidden="true" viewBox="0 0 128 72" fill="#282338" shape-rendering="crispEdges">'
const star=(x:number,y:number,n=1)=>'<path transform="translate('+x+' '+y+') scale('+n+')" fill="#fffae4" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z"/>'
const end=star(14,18)+star(101,12,1.3)+star(21,51,.7)+star(107,48,.65)+'</svg>'
const pay=pre+'<path d="M33 15h59v3h3v4h3v34h-3v3H33v-3h-3V18h3Z"/><path fill="#fff1cd" d="M34 17h57v3h2v32h-2v2H34v-2h-2V20h2Z"/><path d="M32 23h61v8H32zM38 36h12v8H38zM38 47h18v2H38zm21 0h6v2h-6Z"/><path fill="#ffb237" d="M39 37h10v6H39Z"/><path d="M77 34h17v3h4v4h3v16h-4v4h-4v3H77v-3h-4v-4h-3V41h3v-4h4z"/><path fill="#83d796" d="M78 36h14v3h4v4h2v12h-3v4h-4v2H78v-3h-4v-4h-2V43h3v-4h3Z"/><path d="M77 47h3v3h3v2h2v-3h2v-3h3v-3h4v4h-3v3h-2v3h-3v3h-5v-3h-2v-2h-2Z"/>'+end
const chat=pre+'<path d="M30 12h45v3h4v28h-3v3H48v4h-4v4h-5v2h-3V46h-6v-4h-4V16h4Z"/><path fill="#fff1cb" d="M31 14h43v3h2v23h-3v2H46v4h-4v3h-4v-7h-7v-3h-3V17h3Z"/><path d="M37 24h6v6h-6zm11 0h6v6h-6zm11 0h6v6h-6zM61 32h36v3h4v21h-4v3h-5v7h-5v-3h-5v-4H61v-3h-4V36h4Z"/><path fill="#8a84ee" d="M62 34h34v3h2v16h-3v2h-6v6h-3v-3h-4v-3H62v-2h-3V38h3Z"/><path fill="#fff4e0" d="M72 40h5v2h3v-2h5v5h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-1Z"/>'+end
let bars=''

for(const sign of [-1,1])for(let i=0;i<5;i++){const h=[9,20,12,26,8][i]

bars+='<rect x="'+(62+sign*(25+5*i))+'" y="'+(34-h/2)+'" width="3" height="'+h+'"/>'}

const voice=pre+bars+'<path d="M57 9h14v3h4v4h2v22h-3v4h-4v3H58v-3h-4v-4h-3V16h2v-4h4Z"/><path fill="#fff2ce" d="M58 11h12v3h3v4h2v18h-3v4h-4v2h-9v-2h-3v-4h-3V18h2v-4h3Z"/><path fill="#ff8956" d="M53 28h20v7h-2v4h-4v2h-8v-2h-3v-4h-3Z"/><path d="M53 18h8v3h-8zm0 6h8v3h-8zm14-6h8v3h-8zm0 6h8v3h-8zM44 31h4v8h3v5h4v3h5v2h9v-2h5v-4h3v-6h3v-6h4v9h-3v6h-4v4h-5v3h-6v6h10v4H52v-4h10v-6h-6v-3h-5v-4h-4v-5h-3Z"/>'+end

export const projectArt = { payment: pay, chat, voice } as const
