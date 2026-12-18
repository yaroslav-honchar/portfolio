import { useDemoStep } from '../hooks/useDemoStep'
import { waveBars } from '../utils/waveBars'

const DEMO_TRANSCRIPT = 'Follow-up scheduled for Friday.'

const DEMO_TYPING_STEP_MS = 48

const DEMO_WAVE_BARS = waveBars(27)

type VoiceDemoProps = { reduce: boolean }

export const VoiceDemo = ({ reduce }: VoiceDemoProps) => {
  const typed = useDemoStep(DEMO_TRANSCRIPT.length, DEMO_TYPING_STEP_MS, reduce)

  return (
    <>
      <div id="waves" className="flex items-center gap-1 h-[74px]">
        {DEMO_WAVE_BARS.map((bar, i) => (
          <i
            key={i}
            className="w-[5px] bg-demo-wave origin-center animate-[wave_.5s_ease-in-out_4_alternate]"
            style={{ height: bar.height + 'px', animationDelay: bar.delay + 's' }}
          />
        ))}
      </div>
      <span id="transcript" className="min-h-[38px] text-center">
        {DEMO_TRANSCRIPT.slice(0, typed)}
      </span>
    </>
  )
}
