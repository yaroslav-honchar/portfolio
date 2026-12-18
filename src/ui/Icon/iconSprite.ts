const catHead = `<path fill="#292438" d="M2 0h3v1h2v2h8V1h2V0h3v6h2v8h-2v2h-3v2H5v-2H2v-2H0V6h2Z"/>
<path fill="#ff9944" d="M3 2h2v1h1v2h10V3h1V2h2v5h1v6h-2v2h-3v1H7v-1H4v-2H2V7h1Z"/>
<path fill="#df572f" d="M7 5h2v2H7zm3 0h2v3h-2zm3 0h2v2h-2zM2 9h2v1H2zm16 0h2v1h-2z"/>
<path fill="#fff1d2" d="M8 12h6v1h3v2h-2v1H7v-1H5v-2h3Z"/>
<path fill="#ffb5a2" d="M3 11h2v1H3zm14 0h2v1h-2Z"/>`

const catFace = (id: string, features: string) => `<symbol id="${id}" viewBox="0 0 22 18">
${catHead}
${features}
</symbol>`

// The spark is drawn outside the sprite too: the share image places it as path data in a square of `sparkSize` art px.
export const sparkSize = 13

export const sparkPath = 'M6 0h1v3h1v2h2v1h3v1h-3v1H8v2H7v3H6v-3H5V8H3V7H0V6h3V5h2V3h1z'

export const iconSprite = `${catFace('cat', '<path fill="#292438" d="M6 9h2v3H6zm8 0h2v3h-2zm-4 3h2v1h-2zm-1 1h1v1H9zm3 0h1v1h-1z"/>')}
${catFace('catPleased', '<path fill="#292438" d="M6 9h2v1H6zM5 10h1v1H5zM8 10h1v1H8zM14 9h2v1h-2zM13 10h1v1h-1zM16 10h1v1h-1zM10 12h2v1h-2zM8 13h1v1H8zM9 14h4v1H9zM13 13h1v1h-1z"/>')}
${catFace('catWaiting', '<path fill="#fff1d2" d="M5 8h4v4H5zM13 8h4v4h-4z"/><path fill="#292438" d="M7 8h2v3H7zM15 8h2v3h-2zM10 12h2v1h-2zM10 14h2v1h-2z"/>')}
${catFace('catSad', '<path fill="#292438" d="M6 10h2v2H6zM14 10h2v2h-2zM7 7h2v1H7zM5 8h2v1H5zM13 7h2v1h-2zM15 8h2v1h-2zM10 12h2v1h-2zM10 13h2v1h-2zM9 14h1v1H9zM12 14h1v1h-1z"/><path fill="#6fb8f0" d="M6 12h1v2H6z"/>')}
<symbol id="download" viewBox="0 0 20 20"><path d="M9 1h2v8h2V7h3v2h-2v2h-2v2H8v-2H6V9H4V7h3v2h2zM1 13h2v3h14v-3h2v5H1z"/></symbol>
<symbol id="email" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M0 3h20v14H0zm3 2h14v1h-2v2h-3v2H8V8H5V6H3zM2 8v7h16V8h-2v2h-3v2H7v-2H4V8Z"/></symbol>
<symbol id="linkedin" viewBox="0 0 24 24"><path d="M3 2H21Q22 2 22 3V21Q22 22 21 22H3Q2 22 2 21V3Q2 2 3 2ZM5 9V19H8V9ZM6.5 4.2A1.8 1.8 0 1 0 6.5 7.8A1.8 1.8 0 1 0 6.5 4.2ZM10 9V19H13V14Q13 11.6 14.8 11.6Q16 11.6 16 14V19H19V13Q19 8.7 15.8 8.7Q14 8.7 13 10.1V9Z" fill-rule="evenodd"/></symbol>
<symbol id="github" viewBox="0 0 24 24"><path d="M12 .9C5.7.9.7 6 .7 12.2c0 5 3.2 9.2 7.7 10.7.6.1.8-.2.8-.6v-2.2c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.3.9.1-.7.4-1.2.7-1.5-2.5-.3-5.2-1.3-5.2-5.6 0-1.2.5-2.2 1.2-3-.1-.3-.5-1.5.1-3.1 0 0 .9-.3 3.1 1.1a11 11 0 0 1 5.7 0c2.2-1.4 3.1-1.1 3.1-1.1.6 1.6.2 2.8.1 3.1.7.8 1.2 1.8 1.2 3 0 4.3-2.6 5.3-5.2 5.6.4.4.8 1.1.8 2.2v3.1c0 .4.2.7.8.6a11.3 11.3 0 0 0 7.7-10.7C23.3 6 18.3.9 12 .9Z"/></symbol>
<symbol id="rotate" viewBox="0 0 24 24"><path d="M5 5h14v2H5zm-3 2h3v2H2zm17 0h3v2h-3zM0 9h2v6H0zm22 0h2v6h-2zM2 15h3v2H2zm17 0h3v2h-3zM5 17h7v-3h2v2h2v2h2v1h-2v2h-2v2h-2v-4H5z"/></symbol>
<symbol id="pin" viewBox="0 0 16 20"><path fill-rule="evenodd" d="M4 0h8v2h2v2h2v7h-2v2h-2v3h-2v2H9v2H7v-2H6v-2H4v-3H2v-2H0V4h2V2h2zm1 5h6v6H5z"/></symbol>
<symbol id="spark" viewBox="0 0 ${sparkSize} ${sparkSize}"><path d="${sparkPath}"/></symbol>
<symbol id="folder" viewBox="0 0 22 18"><path fill="#282338" d="M0 1h10v2h10v4h2v5h-1v6H0z"/><path fill="#fa8a3e" d="M2 3h7v2h9v2H4v4H2z"/><path fill="#ffcc5e" d="M5 9h15v3h-1v4H3v-4h2z"/></symbol>
<symbol id="copyIcon" viewBox="0 0 20 20"><path d="M6 1h13v13h-4v-2h2V3H8v2H6zM1 6h13v13H1zm2 2v9h9V8z" fill-rule="evenodd"/></symbol>
<symbol id="soundOn" viewBox="0 0 18 18"><path d="M1 6h4V4h2V2h2v14H7v-2H5v-2H1Zm10 1h2v4h-2Zm3-3h2v2h-2Zm2 2h2v6h-2Zm-2 6h2v2h-2Z"/></symbol>
<symbol id="soundOff" viewBox="0 0 18 18"><path d="M1 6h4V4h2V2h2v14H7v-2H5v-2H1Zm10 0h2v2h-2Zm4 0h2v2h-2Zm-2 2h2v2h-2Zm-2 2h2v2h-2Zm4 0h2v2h-2Z"/></symbol>
<symbol id="close" viewBox="0 0 18 18"><path d="m3 1 6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6Z"/></symbol>
<symbol id="back" viewBox="0 0 18 18"><path d="M7 3h2v2H7v2H5v2h12v2H5v2h2v2h2v2H7v-2H5v-2H3v-2H1V9h2V7h2V5h2Z"/></symbol>
`
