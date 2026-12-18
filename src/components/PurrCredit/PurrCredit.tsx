// CC BY 4.0 requires all of it: title, author, source, licence and that the sound was changed.
const sound = { title: 'The cat purrs', author: 'SiriusParsec', url: 'https://freesound.org/people/SiriusParsec/sounds/532700/' } as const
const licence = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' } as const

const link = 'border-b-2 border-b-accent wrap-anywhere'

export const PurrCredit = () => {
  return (
    <p className="mt-[1.2rem] mx-0 mb-0 font-mono font-normal text-[.8rem]/[1.9]">
      Purr sound: “{sound.title}” by{' '}
      <a className={link} href={sound.url} target="_blank" rel="noopener noreferrer">{sound.author}</a>,{' '}
      <a className={link} href={licence.url} target="_blank" rel="noopener noreferrer">{licence.name}</a>, shortened
    </p>
  )
}
