// CC BY requires the title, author, source, licence and whether the sound was changed.
const credits = [
  {
    label: 'Purr sound',
    title: 'The cat purrs',
    author: 'SiriusParsec',
    url: 'https://freesound.org/people/SiriusParsec/sounds/532700/',
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    change: ', shortened',
  },
  {
    label: 'Light switch sound',
    title: 'ClickingOfLightSwitch',
    author: '150112',
    url: 'https://freesound.org/people/150112/sounds/324727/',
    licence: { name: 'CC BY-NC 3.0', url: 'https://creativecommons.org/licenses/by-nc/3.0/' },
    change: '',
  },
] as const

const link = 'border-b-2 border-b-accent wrap-anywhere'

export const SoundCredits = () => {
  return (
    <div className="mt-[1.2rem] font-mono font-normal text-[.8rem]/[1.9]">
      {credits.map(({ label, title, author, url, licence, change }) => (
        <p key={url} className="m-0">
          {label}: “{title}” by{' '}
          <a className={link} href={url} target="_blank" rel="noopener noreferrer">{author}</a>,{' '}
          <a className={link} href={licence.url} target="_blank" rel="noopener noreferrer">{licence.name}</a>{change}
        </p>
      ))}
    </div>
  )
}
