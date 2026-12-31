'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, CheckCircle2, Loader2 } from 'lucide-react'
import SignInModal from '@/components/SignInModal'
import { useAuth, User } from '@/contexts/AuthContext'
import { fundraiserService, FundraiserCategory } from '@/services/fundraiser.service'
import { Project, projectService } from '@/services/project.service'
import Intro from './Intro'
import { ErrorText, primaryBtn, secondaryBtn } from './fields'
import { clearDraft, EMPTY_FORM, Errors, FundraiserForm, newProgress, readDraft, sendFundraiser, stepErrors, STEPS, writeDraft } from './form'
import { BeneficiaryStep, CauseStep, FilesStep, ReviewStep, StoryStep } from './steps'

export default function StartFundraiser() {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return (
      <main className="min-h-screen pt-20 flex items-center justify-center bg-gray-50" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" aria-hidden="true" />
        <span className="sr-only">Loading</span>
      </main>
    )
  }
  return user ? <FundraiserFormPage key={user.id} user={user} /> : <Intro />
}

function FundraiserFormPage({ user }: { user: User }) {
  const [form, setForm] = useState<FundraiserForm>(EMPTY_FORM)
  const [images, setImages] = useState<File[]>([])
  const [documents, setDocuments] = useState<File[]>([])
  const [agreed, setAgreed] = useState(false)
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState<Errors>({})
  const [restored, setRestored] = useState(false)
  const [ready, setReady] = useState(false)

  const [projects, setProjects] = useState<Project[]>([])
  const [projectsState, setProjectsState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [categories, setCategories] = useState<FundraiserCategory[]>([])

  const [sending, setSending] = useState('')
  const [sendError, setSendError] = useState('')
  const [signInAgain, setSignInAgain] = useState(false)
  const [sent, setSent] = useState(false)
  const progress = useRef(newProgress())
  const heading = useRef<HTMLHeadingElement>(null)

  const loadProjects = useCallback(async () => {
    setProjectsState('loading')
    try {
      const res = await projectService.getProjects({ limit: 100 })
      setProjects(res.data || [])
      setProjectsState('ready')
    } catch {
      setProjectsState('failed')
    }
    // Only used to file the fundraiser under the matching category; the form works without it.
    fundraiserService.getCategories().then(res => setCategories(res.data || [])).catch(() => {})
  }, [])
  useEffect(() => { loadProjects() }, [loadProjects])

  // The typed answers are kept in this browser until the fundraiser is sent.
  useEffect(() => {
    const draft = readDraft(user.id)
    if (draft) { setForm(draft); setRestored(true) }
    setReady(true)
  }, [user.id])
  useEffect(() => {
    if (!ready || sent || form === EMPTY_FORM) return
    const timer = setTimeout(() => writeDraft(user.id, form), 500)
    return () => clearTimeout(timer)
  }, [form, ready, sent, user.id])

  // Photos and documents can't be kept, so warn before the page is closed or reloaded.
  const filesAtRisk = !sent && images.length + documents.length > 0
  useEffect(() => {
    if (!filesAtRisk) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [filesAtRisk])

  const showStep = useCallback((next: number) => {
    setErrors({})
    setSendError('')
    setStep(next)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }, [])

  // Each step is a browser history entry, so the phone's Back button goes to the previous step.
  const goTo = useCallback((next: number) => {
    window.history.pushState(null, '', `?step=${next}`)
    showStep(next)
  }, [showStep])
  const busy = useRef(false)
  busy.current = !!sending || sent
  const reached = useRef(1)
  reached.current = Math.max(reached.current, step)
  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname)
    const onPop = () => {
      if (busy.current || window.location.pathname !== '/fundraiser/start') return
      const wanted = Number(new URLSearchParams(window.location.search).get('step')) || 1
      showStep(Math.min(Math.max(wanted, 1), reached.current))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [showStep])

  const set = useCallback((changes: Partial<FundraiserForm>) => {
    setForm(prev => ({ ...prev, ...changes }))
    setErrors(prev => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in changes))))
  }, [])

  const showErrors = (found: Errors) => {
    setErrors(found)
    requestAnimationFrame(() => {
      const field = document.getElementById(Object.keys(found)[0])
      field?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: 'center' }) // clear of the fixed header
    })
  }

  const next = () => {
    const found = stepErrors(step, form, images, documents)
    if (Object.keys(found).length) return showErrors(found)
    goTo(step + 1)
  }

  const startAgain = () => {
    clearDraft(user.id)
    setForm(EMPTY_FORM)
    setImages([])
    setDocuments([])
    setAgreed(false)
    setRestored(false)
    reached.current = 1
    goTo(1)
  }

  const send = async () => {
    // A restored draft has no files, and dates can pass, so every step is checked again.
    for (let s = 1; s <= 4; s++) {
      const found = stepErrors(s, form, images, documents)
      if (Object.keys(found).length) { goTo(s); return showErrors(found) }
    }
    if (!agreed) return showErrors({ agreed: 'Tick the box to confirm before sending' })

    setSendError('')
    setSending('Starting')
    try {
      await sendFundraiser(form, images, documents, categories, projects, progress.current, setSending)
      clearDraft(user.id)
      setSent(true)
      window.scrollTo(0, 0)
    } catch (err: any) {
      // Already created: a kept draft would lead to sending the same fundraiser twice.
      if (progress.current.fundraiserId) clearDraft(user.id)
      if (err.status === 401) {
        setSendError('Your sign-in has expired. Sign in again, then press the button once more. Nothing you added is lost.')
        setSignInAgain(true)
      } else {
        const reason = (err.message || 'Something went wrong').replace(/\.$/, '')
        setSendError(`${reason}. Nothing you added is lost. Check your connection and try again.`)
      }
    } finally {
      setSending('')
    }
  }

  if (sent) {
    return (
      <main className="min-h-screen pt-20 bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
          <CheckCircle2 className="w-12 h-12 text-green-600" aria-hidden="true" />
          <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">Your fundraiser has been sent</h1>
          <p className="mt-3 text-lg text-gray-700">
            The Ziddi Mumbaikar team will now check <strong className="break-words">{form.title}</strong> and its documents. It appears on the Fundraisers page once it is approved.
          </p>
          <p className="mt-3 text-gray-700">
            If you need to change something, call the helpline on <a href="tel:+919773344447" className="text-primary-700 font-semibold underline">+91 97733 44447</a>.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/fundraisers" className={primaryBtn}>See fundraisers</Link>
            <Link href="/" className={secondaryBtn}>Go to the home page</Link>
          </div>
        </div>
      </main>
    )
  }

  // Once the fundraiser exists its text is fixed; only the remaining files are sent on "Try again".
  const partlySent = !!progress.current.fundraiserId
  const locked = !!sending || partlySent

  return (
    <main className="min-h-screen pt-20 bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 lg:grid lg:grid-cols-[220px_1fr] lg:gap-12">
        <aside>
          <p className="font-display text-xl font-bold text-navy-900">Start a fundraiser</p>
          <div className="mt-3 lg:hidden">
            <p className="text-sm text-gray-700">Step {step} of {STEPS.length}</p>
            <div className="mt-2 h-1.5 rounded-full bg-gray-200" aria-hidden="true">
              <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${(step / STEPS.length) * 100}%` }} />
            </div>
          </div>
          <ol className="hidden lg:block mt-6 space-y-5 sticky top-28">
            {STEPS.map((s, i) => {
              const n = i + 1
              const done = n < step
              const body = (
                <>
                  <span className={`flex w-7 h-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? 'bg-green-700 text-white' : n === step ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                    {done ? <Check className="w-4 h-4" aria-hidden="true" /> : n}
                  </span>
                  <span className="text-left">
                    <span className={`block text-sm font-semibold ${n > step ? 'text-gray-600' : 'text-navy-900'}`}>{s.title}</span>
                    <span className="block text-sm text-gray-600">{s.hint}</span>
                  </span>
                </>
              )
              return (
                <li key={s.title} aria-current={n === step ? 'step' : undefined}>
                  {done && !locked
                    ? <button type="button" onClick={() => goTo(n)} className="flex gap-3 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">{body}</button>
                    : <div className="flex gap-3">{body}</div>}
                </li>
              )
            })}
          </ol>
        </aside>

        <div className="mt-6 lg:mt-0 min-w-0">
          {restored && step === 1 && (
            <div className="mb-4 rounded-lg border border-gray-300 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
              <p className="flex-1 text-sm text-gray-800">Your earlier answers are back. Photos and documents need to be added again.</p>
              <button type="button" onClick={startAgain} className="text-sm font-semibold text-primary-700 underline text-left">Clear and start again</button>
            </div>
          )}
          <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
            <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-bold text-navy-900 focus:outline-none">{STEPS[step - 1].title}</h1>
            <fieldset disabled={locked} className="mt-6 min-w-0">
              {step === 1 && <CauseStep {...{ form, set, errors, projects, projectsState }} onRetry={loadProjects} canFeature={user.role === 'admin'} />}
              {step === 2 && <BeneficiaryStep {...{ form, set, errors }} />}
              {step === 3 && <StoryStep {...{ form, set, errors }} />}
              {step === 4 && (
                <FilesStep images={images} setImages={f => { setImages(f); setErrors({}) }} documents={documents} setDocuments={f => { setDocuments(f); setErrors({}) }} errors={errors} />
              )}
              {step === 5 && (
                <ReviewStep {...{ form, set, errors, images, documents, agreed, goTo }} setAgreed={v => { setAgreed(v); setErrors({}) }}
                  projectName={projects.find(p => p.id === form.projectId)?.name || ''} contact={{ email: user.email, phone: user.phone }} />
              )}
            </fieldset>

            <div className="mt-8 border-t border-gray-200 pt-6">
              {sendError && (
                <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 p-4">
                  {partlySent && <p className="font-semibold text-gray-900">Your fundraiser was created, but some files are still missing.</p>}
                  <ErrorText>{sendError}</ErrorText>
                </div>
              )}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                {step > 1 ? <button type="button" onClick={() => goTo(step - 1)} disabled={locked} className={secondaryBtn}>Back</button> : <span />}
                {step < 5
                  ? <button type="button" onClick={next} className={primaryBtn}>Continue</button>
                  : (
                    <button type="button" onClick={send} disabled={!!sending} className={primaryBtn}>
                      {sending ? <><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Sending</> : partlySent ? 'Send the remaining files' : 'Send for review'}
                    </button>
                  )}
              </div>
              <p role="status" className="mt-3 text-sm text-gray-700 sm:text-right">{sending && `${sending}. Keep this page open.`}</p>
            </div>
          </div>
        </div>
      </div>
      {signInAgain && <SignInModal isOpen stayOnPage onClose={() => setSignInAgain(false)} />}
    </main>
  )
}
