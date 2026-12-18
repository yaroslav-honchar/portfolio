import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { flushSync } from 'react-dom'

import type { ContactMessage } from '@/contracts/contact.schema'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

import { emptyContactValues, rejectedNotes, type ContactField, type FieldNotes } from '../model/contactForm'
import { clearDraft, keepDraft } from '../model/draft'
import { useContactDraft } from './useContactDraft'
import { useContactSend } from './useContactSend'

// Only dynamically: it brings zod.
const importCheck = () => import('../model/contactCheck')

export const useContactForm = () => {
  const draft = useContactDraft()
  const { sendState, send, reset } = useContactSend()

  const [changed, setValues] = useState<ContactMessage>()
  const [notes, setNotes] = useState<FieldNotes>({})
  const [isLoadingCheck, setIsLoadingCheck] = useState(false)
  const loadedCheck = useRef<Awaited<ReturnType<typeof importCheck>>>(undefined)

  const values = changed ?? draft
  const isBusy = isLoadingCheck || sendState.status === 'pending'

  const loadCheck = async () => {
    loadedCheck.current ??= await importCheck().catch(() => undefined)

    return loadedCheck.current
  }

  const edit = (name: ContactField, value: string) => {
    const next = { ...values, [name]: value }

    setValues(next)
    keepDraft(next)
    if (notes[name]) setNotes(loadedCheck.current?.recheckNotes(notes, next) ?? { ...notes, [name]: undefined })
    if (!isBusy) reset()
  }

  const field = (name: ContactField) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    error: notes[name],
    readOnly: isBusy,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(name, event.target.value),
  })

  const showNotes = (form: HTMLFormElement, found: FieldNotes) => {
    // Render the notes first, so the focused field is announced with its note.
    flushSync(() => {
      setNotes(found)
      reset()
    })
    focusFirstNoted(form, found)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isBusy) return

    // `currentTarget` is null after an await.
    const form = event.currentTarget
    const honeypot = honeypotValue(form)
    // No await once the check is loaded: iOS moves the focus only within the visitor's own event.
    let loaded = loadedCheck.current

    if (!loaded) {
      setIsLoadingCheck(true)
      loaded = await loadCheck()
      setIsLoadingCheck(false)
    }

    // Without the check the server still validates.
    const check = loaded?.checkContact(values) ?? { isValid: true, message: values }

    if (!check.isValid) return showNotes(form, check.notes)

    setNotes({})
    const error = await send({ ...check.message, [CONTACT_HONEYPOT_FIELD]: honeypot })

    if (!error) {
      setValues(emptyContactValues)
      clearDraft()
      return
    }

    if (error.kind === 'rejected') setNotes(rejectedNotes(error.fields))
  }

  return { field, submit, loadCheck, isBusy, sendState }
}

const honeypotValue = (form: HTMLFormElement) => {
  const value = new FormData(form).get(CONTACT_HONEYPOT_FIELD)

  return typeof value === 'string' ? value : ''
}

const focusFirstNoted = (form: HTMLFormElement, notes: FieldNotes) => {
  const control = form.elements.namedItem(Object.keys(notes)[0])

  if (control instanceof HTMLElement) control.focus()
}
