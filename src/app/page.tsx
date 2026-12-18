import { CaseDialog, CaseDialogProvider } from '@/components/CaseDialog'
import { PurrCredit } from '@/components/PurrCredit'
import { sectionIds } from '@/config/sections'
import { GameWindowProvider } from '@/lib/gameWindow'
import { IconSprite } from '@/ui/Icon'
import { Achievements } from '@/widgets/achievements'
import { Contact } from '@/widgets/contact'
import { Education } from '@/widgets/education'
import { Experience } from '@/widgets/experience'
import { GameWindow, PlayGame } from '@/widgets/game'
import { Hero } from '@/widgets/hero'
import { Footer, Header, SkipLink } from '@/widgets/layout'
import { Projects } from '@/widgets/projects'
import { Skills } from '@/widgets/skills'

const Home = () => {
  return (
    <CaseDialogProvider>
      <GameWindowProvider>
        <IconSprite />
        <SkipLink />
        <Header />
        <main id={sectionIds.home} tabIndex={-1}>
          <Hero />

          <Achievements />

          <Projects />

          <Experience />

          <Skills />

          <Education />
        </main>

        <Footer contact={<Contact />} playGame={<PlayGame />} credit={<PurrCredit />} />

        <CaseDialog />
        <GameWindow />
      </GameWindowProvider>
    </CaseDialogProvider>
  )
}

export default Home
