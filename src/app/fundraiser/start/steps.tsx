'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Crop, FileText, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import ImageEditor from '@/components/ImageEditor'
import { Project } from '@/services/project.service'
import { Checkbox, ErrorText, Field, secondaryBtn } from './fields'
import {
  acceptFiles, buildDescription, Errors, formatDay, formatRupees, FundraiserForm, localDate,
  MAX_DOCUMENTS, MAX_IMAGES, RELATIONS, relationLabel,
} from './form'

type SetForm = (changes: Partial<FundraiserForm>) => void
interface StepProps { form: FundraiserForm; set: SetForm; errors: Errors }

// ── Step 1 ──────────────────────────────────────────────────────────────────
export function CauseStep({ form, set, errors, projects, projectsState, onRetry, canFeature }: StepProps & {
  projects: Project[]
  projectsState: 'loading' | 'ready' | 'failed'
  onRetry: () => void
  canFeature: boolean
}) {
  return (
    <div className="space-y-7">
      <fieldset aria-describedby={errors.projectId ? 'projectId-error' : undefined}>
        <legend className="text-sm font-semibold text-gray-800">What is it for?</legend>
        {projectsState === 'loading' && (
          <p className="mt-3 flex items-center gap-2 text-gray-600" role="status">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading the list of causes
          </p>
        )}
        {(projectsState === 'failed' || (projectsState === 'ready' && !projects.length)) && (
          <div className="mt-3 rounded-lg border border-gray-300 p-4">
            <p className="text-gray-800">The list of causes could not be loaded. Check your connection and try again.</p>
            <button type="button" onClick={onRetry} className={`${secondaryBtn} mt-3`}>Try again</button>
          </div>
        )}
        {projectsState === 'ready' && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.map((p, i) => {
              const checked = form.projectId === p.id
              return (
                <label key={p.id} className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary-200 ${checked ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-gray-400'}`}>
                  <input type="radio" name="projectId" id={i === 0 ? 'projectId' : undefined} value={p.id} checked={checked}
                    onChange={() => set({ projectId: p.id })} className="mt-0.5 w-5 h-5 flex-shrink-0 accent-primary-600" />
                  <span>
                    <span className="block font-semibold text-gray-900">{p.name}</span>
                    {p.short_description && <span className="block text-sm text-gray-600">{p.short_description}</span>}
                  </span>
                </label>
              )
            })}
          </div>
        )}
        <ErrorText id="projectId-error">{errors.projectId}</ErrorText>
      </fieldset>

      <Field id="title" label="Title" help="Say who needs help and what for." error={errors.title} count={`${form.title.length} of 100`}>
        <input type="text" value={form.title} maxLength={100} onChange={e => set({ title: e.target.value })} placeholder="Help my brother recover after a stroke" />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Field id="goal" label="Amount needed (₹)" error={errors.goal} count={form.goal ? formatRupees(form.goal) : undefined}>
          <input type="text" inputMode="numeric" value={form.goal} maxLength={9} onChange={e => set({ goal: e.target.value.replace(/\D/g, '') })} placeholder="100000" />
        </Field>
        <Field id="neededBy" label="Needed by" optional error={errors.neededBy}>
          <input type="date" value={form.neededBy} min={localDate(1)} onChange={e => set({ neededBy: e.target.value })} />
        </Field>
      </div>

      <div className="space-y-4">
        <Checkbox id="isUrgent" label="This is urgent" help="Use this when the money is needed within days. It adds an Urgent label." checked={form.isUrgent} onChange={v => set({ isUrgent: v })} />
        {canFeature && (
          <Checkbox id="isFeatured" label="Show as featured" help="Only the Ziddi Mumbaikar team sees this option." checked={form.isFeatured} onChange={v => set({ isFeatured: v })} />
        )}
      </div>
    </div>
  )
}

// ── Step 2 ──────────────────────────────────────────────────────────────────
export function BeneficiaryStep({ form, set, errors }: StepProps) {
  return (
    <div className="space-y-7">
      <p className="text-gray-700">These details are shown on the fundraiser page. Please don&apos;t add phone numbers or a full address.</p>
      <Field id="beneficiaryName" label="Name of the person or group" error={errors.beneficiaryName}>
        <input type="text" value={form.beneficiaryName} maxLength={100} onChange={e => set({ beneficiaryName: e.target.value })} />
      </Field>
      <Field id="relation" label="Who are they to you?" optional>
        <select value={form.relation} onChange={e => set({ relation: e.target.value })}>
          <option value="">Choose one</option>
          {RELATIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Field id="locality" label="Area" optional>
          <input type="text" value={form.locality} maxLength={100} onChange={e => set({ locality: e.target.value })} placeholder="Andheri West" />
        </Field>
        <Field id="city" label="City" optional>
          <input type="text" value={form.city} maxLength={100} onChange={e => set({ city: e.target.value })} />
        </Field>
      </div>
    </div>
  )
}

// ── Step 3 ──────────────────────────────────────────────────────────────────
export function StoryStep({ form, set, errors }: StepProps) {
  return (
    <div className="space-y-7">
      <Field id="shortDescription" label="In one or two sentences" help="Shown in the list of fundraisers and when the page is shared. 50 to 200 characters."
        error={errors.shortDescription} count={`${form.shortDescription.length} of 200`}>
        <textarea rows={3} maxLength={200} value={form.shortDescription} onChange={e => set({ shortDescription: e.target.value })} />
      </Field>
      <Field id="story" label="The full story" help="What happened, what is needed now, and what has been done so far. At least 200 characters."
        error={errors.story} count={`${form.story.trim().length} characters`}>
        <textarea rows={9} value={form.story} onChange={e => set({ story: e.target.value })} />
      </Field>
      <Field id="currentSituation" label="How things are today" optional>
        <textarea rows={4} value={form.currentSituation} onChange={e => set({ currentSituation: e.target.value })} />
      </Field>
      <Field id="fundsUsage" label="How the money will be used" optional help="A simple list helps, such as surgery, medicines and hospital stay.">
        <textarea rows={4} value={form.fundsUsage} onChange={e => set({ fundsUsage: e.target.value })} />
      </Field>
    </div>
  )
}

// ── Step 4 ──────────────────────────────────────────────────────────────────
/** A picture of a chosen file; frees its temporary address when it goes away. */
function Preview({ file, className }: { file: File; className: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={className} /> : <div className={className} />
}

function Problems({ items }: { items: string[] }) {
  if (!items.length) return null
  return <div role="alert">{items.map(p => <ErrorText key={p}>{p}</ErrorText>)}</div>
}

const pickerCls = 'flex items-center justify-center gap-2 w-full px-4 py-6 rounded-lg border-2 border-dashed cursor-pointer text-gray-800 font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary-200 hover:border-primary-500'
const smallBtn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

export function FilesStep({ images, setImages, documents, setDocuments, errors }: {
  images: File[]
  setImages: (files: File[]) => void
  documents: File[]
  setDocuments: (files: File[]) => void
  errors: Errors
}) {
  const [cropping, setCropping] = useState<number | null>(null)
  const [imageProblems, setImageProblems] = useState<string[]>([])
  const [documentProblems, setDocumentProblems] = useState<string[]>([])

  const pick = (kind: 'images' | 'documents') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(e.target.files || [])
    e.target.value = '' // so the same file can be chosen again
    const { files, problems } = acceptFiles(kind, kind === 'images' ? images : documents, chosen)
    if (kind === 'images') { setImages(files); setImageProblems(problems) } else { setDocuments(files); setDocumentProblems(problems) }
  }

  return (
    <>
      <div className="space-y-10">
      <section aria-labelledby="photos-heading">
        <h3 id="photos-heading" className="font-semibold text-gray-900">Photos</h3>
        <p className="mt-0.5 text-sm text-gray-600">Up to {MAX_IMAGES}. The first is the cover. JPG, PNG or WebP, 10 MB each.</p>
        {images.length > 0 && (
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {images.map((file, i) => (
              <li key={`${file.name}-${file.size}-${file.lastModified}`} className="rounded-lg border border-gray-300 overflow-hidden">
                <div className="relative">
                  <Preview file={file} className="w-full aspect-video object-cover bg-gray-100" />
                  {i === 0 && <span className="absolute top-2 left-2 px-2 py-1 rounded bg-navy-900 text-white text-xs font-semibold">Cover</span>}
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1.5">
                  {i > 0 && (
                    <button type="button" className={smallBtn} aria-label={`Make photo ${i + 1} the cover`} onClick={() => setImages([file, ...images.filter(f => f !== file)])}>
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Make cover
                    </button>
                  )}
                  <button type="button" className={smallBtn} aria-label={`Crop photo ${i + 1}`} onClick={() => setCropping(i)}>
                    <Crop className="w-4 h-4" aria-hidden="true" /> Crop
                  </button>
                  <button type="button" className={`${smallBtn} text-red-700`} aria-label={`Remove photo ${i + 1}`} onClick={() => setImages(images.filter(f => f !== file))}>
                    <Trash2 className="w-4 h-4" aria-hidden="true" /> Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {images.length < MAX_IMAGES && (
          <label className={`${pickerCls} mt-4 ${errors.images ? 'border-red-500' : 'border-gray-300'}`}>
            <ImagePlus className="w-5 h-5 text-primary-600" aria-hidden="true" /> {images.length ? 'Add more photos' : 'Choose photos'}
            <input id="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick('images')} />
          </label>
        )}
        <ErrorText>{errors.images}</ErrorText>
        <Problems items={imageProblems} />
      </section>

      <section aria-labelledby="documents-heading">
        <h3 id="documents-heading" className="font-semibold text-gray-900">Documents</h3>
        <p className="mt-0.5 text-sm text-gray-600">Estimates, bills, medical reports or a fee letter. Up to {MAX_DOCUMENTS}. PDF, Word, JPG or PNG, 10 MB each.</p>
        <p className="mt-3 rounded-lg bg-amber-50 border border-amber-300 p-3 text-sm text-gray-900">
          Our team checks these and may show some of them to donors, such as a hospital estimate. ID proofs, bank papers and full medical reports stay private. Cover Aadhaar, PAN and bank account numbers before you add them.
        </p>
        {documents.length > 0 && (
          <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-300">
            {documents.map((file, i) => (
              <li key={`${file.name}-${file.size}`} className="flex items-center gap-3 pl-4 pr-1.5 py-1.5">
                <FileText className="w-5 h-5 text-gray-500 flex-shrink-0" aria-hidden="true" />
                <span className="flex-1 min-w-0 truncate text-gray-900">{file.name}</span>
                <button type="button" className={`${smallBtn} text-red-700`} aria-label={`Remove ${file.name}`} onClick={() => setDocuments(documents.filter((_, idx) => idx !== i))}>
                  <Trash2 className="w-4 h-4" aria-hidden="true" /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {documents.length < MAX_DOCUMENTS && (
          <label className={`${pickerCls} mt-4 ${errors.documents ? 'border-red-500' : 'border-gray-300'}`}>
            <Upload className="w-5 h-5 text-primary-600" aria-hidden="true" /> {documents.length ? 'Add more documents' : 'Choose documents'}
            <input id="documents" type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="sr-only" onChange={pick('documents')} />
          </label>
        )}
        <ErrorText>{errors.documents}</ErrorText>
        <Problems items={documentProblems} />
      </section>
    </div>

      {cropping !== null && images[cropping] && (
        <ImageEditor file={images[cropping]} aspectRatio={16 / 9} onCancel={() => setCropping(null)}
          onSave={edited => { setImages(images.map((f, i) => i === cropping ? edited : f)); setCropping(null) }} />
      )}
    </>
  )
}

// ── Step 5 ──────────────────────────────────────────────────────────────────
function Section({ title, step, goTo, children }: { title: string; step: number; goTo: (step: number) => void; children: React.ReactNode }) {
  return (
    <section className="py-6 first:pt-0">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <button type="button" onClick={() => goTo(step)} aria-label={`Change ${title.toLowerCase()}`} className={`${smallBtn} text-primary-700`}>Change</button>
      </div>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 sm:flex sm:gap-4">
      <dt className="text-gray-600 sm:w-36 flex-shrink-0">{label}</dt>
      <dd className="text-gray-900 min-w-0 break-words">{children}</dd>
    </div>
  )
}

export function ReviewStep({ form, set, errors, images, documents, projectName, contact, agreed, setAgreed, goTo }: StepProps & {
  images: File[]
  documents: File[]
  projectName: string
  contact: { email: string; phone?: string }
  agreed: boolean
  setAgreed: (agreed: boolean) => void
  goTo: (step: number) => void
}) {
  const place = [form.locality.trim(), form.city.trim()].filter(Boolean).join(', ')
  return (
    <div>
      <div className="divide-y divide-gray-200">
        <Section title="Cause and goal" step={1} goTo={goTo}>
          <dl>
            <Row label="Title">{form.title}</Row>
            <Row label="Cause">{projectName}</Row>
            <Row label="Amount needed">{formatRupees(form.goal)}</Row>
            {form.neededBy && <Row label="Needed by">{formatDay(form.neededBy)}</Row>}
            {form.isUrgent && <Row label="Label">Urgent</Row>}
            {form.isFeatured && <Row label="Featured">Yes</Row>}
          </dl>
        </Section>
        <Section title="Who it helps" step={2} goTo={goTo}>
          <dl>
            <Row label="Name">{form.beneficiaryName}</Row>
            {form.relation && <Row label="Relation">{relationLabel(form.relation)}</Row>}
            {place && <Row label="Place">{place}</Row>}
          </dl>
        </Section>
        <Section title="The story" step={3} goTo={goTo}>
          <p className="mt-2 text-gray-900 font-medium break-words">{form.shortDescription}</p>
          <p className="mt-3 text-gray-800 whitespace-pre-line break-words">{buildDescription(form)}</p>
        </Section>
        <Section title="Photos and documents" step={4} goTo={goTo}>
          <ul className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">
            {images.map(f => <li key={`${f.name}-${f.size}-${f.lastModified}`}><Preview file={f} className="w-full aspect-video object-cover rounded bg-gray-100" /></li>)}
          </ul>
          <ul className="mt-3 space-y-1 text-gray-900">
            {documents.map(f => <li key={`${f.name}-${f.size}`} className="truncate">{f.name}</li>)}
          </ul>
        </Section>
      </div>

      <fieldset className="border-t border-gray-200 py-6">
        <legend className="sr-only">Religious giving</legend>
        <p className="font-semibold text-gray-900">Religious giving <span className="font-normal text-gray-500">(optional)</span></p>
        <p className="mt-0.5 text-sm text-gray-600">Tick what this fundraiser can receive. The team checks this too.</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Checkbox id="isZakat" label="Zakat" checked={form.isZakat} onChange={v => set({ isZakat: v })} />
          <Checkbox id="isSadaqah" label="Sadaqah" checked={form.isSadaqah} onChange={v => set({ isSadaqah: v })} />
          <Checkbox id="isLillah" label="Lillah" checked={form.isLillah} onChange={v => set({ isLillah: v })} />
          <Checkbox id="isInterest" label="Bank interest" checked={form.isInterest} onChange={v => set({ isInterest: v })} />
        </div>
      </fieldset>

      <div className="border-t border-gray-200 pt-6 space-y-5">
        <p className="text-gray-800 break-words">
          Your contact details stay as they are on your account: {[contact.email, contact.phone].filter(Boolean).join(', ')}.{' '}
          <Link href="/profile" target="_blank" className="text-primary-700 font-semibold underline">Open my profile</Link>
        </p>
        <div>
          <Checkbox id="agreed" checked={agreed} onChange={setAgreed} label="Everything here is true, and I have permission to share these photos and documents." />
          <p className="mt-1 ml-8 text-sm text-gray-600">
            By sending this you accept the <Link href="/terms" target="_blank" className="text-primary-700 font-semibold underline">Terms of Service</Link>.
          </p>
          <ErrorText>{errors.agreed}</ErrorText>
        </div>
      </div>
    </div>
  )
}
