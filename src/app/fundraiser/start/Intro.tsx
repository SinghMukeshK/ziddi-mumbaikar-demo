'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileText, ImageIcon, PenLine, Phone, Target } from 'lucide-react'
import SignInModal from '@/components/SignInModal'
import { primaryBtn, secondaryBtn } from './fields'

const NEEDED = [
  { icon: Target, title: 'The amount you need', text: 'From ₹1,000 to ₹1,00,00,000, and the date you need it by if there is one.' },
  { icon: PenLine, title: 'The story', text: 'Who needs help, what happened, and how the money will be used.' },
  { icon: ImageIcon, title: 'One to five photos', text: 'The first one becomes the cover of your fundraiser.' },
  { icon: FileText, title: 'At least one document', text: 'For example a hospital estimate, a bill or a fee letter.' },
]

const STEPS = [
  { title: 'Sign in or create an account', text: 'So the team knows who is asking and how to reach you.' },
  { title: 'Fill in five short steps', text: 'What you write is saved on your device, so you can stop and come back.' },
  { title: 'The team checks it', text: 'Ziddi Mumbaikar reviews every request and its documents before it goes on the site.' },
  { title: 'Share it', text: 'Once it is approved, your fundraiser has its own page that you can send to people.' },
]

/** What a visitor who isn't signed in sees at /fundraiser/start. */
export default function Intro() {
  const [modal, setModal] = useState<'signin' | 'signup' | null>(null)

  return (
    <main className="pt-20 bg-white">
      <section className="bg-navy-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <h1 className="font-display text-3xl md:text-5xl font-bold max-w-2xl leading-tight">Start a fundraiser</h1>
          <p className="mt-4 text-lg text-gray-300 max-w-2xl">
            Raise money for treatment, education or another need in Mumbai. Tell us what has happened, and our team will check it before it goes on the site.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={() => setModal('signin')} className={primaryBtn}>Sign in to start</button>
            <button type="button" onClick={() => setModal('signup')} className={secondaryBtn}>Create an account</button>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-navy-900">Keep these ready</h2>
        <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
          {NEEDED.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon className="w-6 h-6 mt-0.5 text-primary-600 flex-shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-semibold text-navy-900">{title}</h3>
                <p className="mt-1 text-gray-600">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-gray-50 border-y border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-navy-900">What happens next</h2>
          <ol className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="flex w-9 h-9 items-center justify-center rounded-full bg-primary-100 text-primary-800 font-bold">{i + 1}</span>
                <h3 className="mt-3 font-semibold text-navy-900">{s.title}</h3>
                <p className="mt-1 text-gray-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <h2 className="font-display text-xl font-bold text-navy-900">Need help with this?</h2>
          <p className="mt-1 text-gray-600">Call the helpline, or look at the fundraisers already on the site.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <a href="tel:+919773344447" className={secondaryBtn}><Phone className="w-4 h-4" aria-hidden="true" /> +91 97733 44447</a>
          <Link href="/fundraisers" className={secondaryBtn}>See fundraisers</Link>
        </div>
      </section>

      {modal && <SignInModal isOpen startWithSignUp={modal === 'signup'} stayOnPage onClose={() => setModal(null)} />}
    </main>
  )
}
