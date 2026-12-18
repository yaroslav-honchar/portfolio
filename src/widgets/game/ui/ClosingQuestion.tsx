import type { Ref } from 'react'

import { Button } from '@/ui/Button'

import type { CssRect } from '../model/window/monitor'

import { landedFade } from '../constants/landedFade'
import { screenPad } from '../constants/screenPad'
import { place } from '../utils/place'

const question = `absolute z-3 grid place-content-center justify-items-center gap-[calc(var(--k)*6px)] bg-screen text-screen-ink text-center ${screenPad} ${landedFade}`
// `m-0`: the page has no reset for `p`.
const questionText = 'm-0 font-mono font-bold text-[length:max(1rem,calc(var(--k)*7px))]/[1.3]'

type ClosingQuestionProps = { rect: CssRect; keepPlayingRef: Ref<HTMLButtonElement>; onClose: () => void; onKeepPlaying: () => void }

export const ClosingQuestion = ({ rect, keepPlayingRef, onClose, onKeepPlaying }: ClosingQuestionProps) => (
  <div className={question} role="alertdialog" aria-labelledby="closeQuestion" aria-describedby="closeQuestion" style={place(rect)}>
    <p id="closeQuestion" className={questionText}>Close the game?</p>
    <div className="flex flex-wrap justify-center gap-[.9rem]">
      <Button size="sm" onClick={onClose}>
        Close
      </Button>
      <Button variant="primary" size="sm" ref={keepPlayingRef} onClick={onKeepPlaying}>
        Keep playing
      </Button>
    </div>
  </div>
)
