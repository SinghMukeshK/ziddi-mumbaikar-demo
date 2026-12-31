import { fundraiserService, FundraiserCategory } from '@/services/fundraiser.service'
import { Project } from '@/services/project.service'

/** Everything typed into the form. Photos and documents are kept apart: they can't be saved as a draft. */
export interface FundraiserForm {
  projectId: string
  title: string
  goal: string
  neededBy: string
  isUrgent: boolean
  isFeatured: boolean
  beneficiaryName: string
  relation: string
  locality: string
  city: string
  shortDescription: string
  story: string
  currentSituation: string
  fundsUsage: string
  isZakat: boolean
  isSadaqah: boolean
  isLillah: boolean
  isInterest: boolean
}

export const EMPTY_FORM: FundraiserForm = {
  projectId: '',
  title: '',
  goal: '',
  neededBy: '',
  isUrgent: false,
  isFeatured: false,
  beneficiaryName: '',
  relation: '',
  locality: '',
  city: 'Mumbai',
  shortDescription: '',
  story: '',
  currentSituation: '',
  fundsUsage: '',
  isZakat: false,
  isSadaqah: false,
  isLillah: false,
  isInterest: false,
}

export const STEPS = [
  { title: 'Cause and goal', hint: 'What it is for and how much' },
  { title: 'Who it helps', hint: 'The person or group' },
  { title: 'The story', hint: 'What happened and what is needed' },
  { title: 'Photos and documents', hint: 'Pictures and proof' },
  { title: 'Check and send', hint: 'Read it once more' },
]

export const RELATIONS: { value: string; label: string }[] = [
  { value: 'self', label: 'Myself' },
  { value: 'mother', label: 'My mother' },
  { value: 'father', label: 'My father' },
  { value: 'wife', label: 'My wife' },
  { value: 'husband', label: 'My husband' },
  { value: 'daughter', label: 'My daughter' },
  { value: 'son', label: 'My son' },
  { value: 'sister', label: 'My sister' },
  { value: 'brother', label: 'My brother' },
  { value: 'relative', label: 'Another relative' },
  { value: 'friend', label: 'A friend' },
  { value: 'organization', label: 'An organisation or NGO' },
  { value: 'other', label: 'Someone else' },
]
export const relationLabel = (value: string) => RELATIONS.find(r => r.value === value)?.label || ''

export const MIN_GOAL = 1000
export const MAX_GOAL = 10000000
export const MAX_IMAGES = 5
export const MAX_DOCUMENTS = 10
const MAX_FILE_BYTES = 10 * 1024 * 1024

export const formatRupees = (value: string | number) => `₹${(Number(value) || 0).toLocaleString('en-IN')}`

/** YYYY-MM-DD on the visitor's own calendar (toISOString would give the UTC day). */
export function localDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const formatDay = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

// ── Checks ──────────────────────────────────────────────────────────────────
export type Errors = Record<string, string>

export function stepErrors(step: number, form: FundraiserForm, images: File[], documents: File[]): Errors {
  const e: Errors = {}
  if (step === 1) {
    if (!form.projectId) e.projectId = 'Choose what the fundraiser is for'
    const title = form.title.trim()
    if (!title) e.title = 'Give your fundraiser a title'
    else if (title.length < 10) e.title = 'Use at least 10 characters'
    const goal = Number(form.goal)
    if (!form.goal) e.goal = 'Enter the amount you need'
    else if (goal < MIN_GOAL) e.goal = `The smallest goal is ${formatRupees(MIN_GOAL)}`
    else if (goal > MAX_GOAL) e.goal = `The largest goal is ${formatRupees(MAX_GOAL)}`
    if (form.neededBy && form.neededBy <= localDate()) e.neededBy = 'Choose a date after today'
  }
  if (step === 2) {
    if (form.beneficiaryName.trim().length < 2) e.beneficiaryName = 'Enter the name of the person or group'
  }
  if (step === 3) {
    const short = form.shortDescription.trim().length
    const story = form.story.trim().length
    if (short < 50) e.shortDescription = `Write at least 50 characters (${short} so far)`
    if (story < 200) e.story = `Write at least 200 characters (${story} so far)`
  }
  if (step === 4) {
    if (!images.length) e.images = 'Add at least one photo'
    if (!documents.length) e.documents = 'Add at least one document'
  }
  return e
}

const IMAGE_TYPES = /\.(jpe?g|png|webp)$/i
const DOCUMENT_TYPES = /\.(pdf|docx?|jpe?g|png)$/i

/** Splits newly chosen files into the ones that can be used and a message for each that can't. */
export function acceptFiles(kind: 'images' | 'documents', current: File[], chosen: File[]) {
  const [types, max, typeHelp] = kind === 'images'
    ? [IMAGE_TYPES, MAX_IMAGES, 'use a JPG, PNG or WebP photo'] as const
    : [DOCUMENT_TYPES, MAX_DOCUMENTS, 'use a PDF, Word, JPG or PNG file'] as const
  const files = [...current]
  const problems: string[] = []
  for (const file of chosen) {
    if (!types.test(file.name)) problems.push(`${file.name}: ${typeHelp}.`)
    else if (file.size > MAX_FILE_BYTES) problems.push(`${file.name} is larger than 10 MB.`)
    else if (files.some(f => f.name === file.name && f.size === file.size)) problems.push(`${file.name} is already added.`)
    else if (files.length >= max) problems.push(`${file.name} was not added: the limit is ${max} files.`)
    else files.push(file)
  }
  return { files, problems }
}

// ── Draft kept in this browser, per account ─────────────────────────────────
const draftKey = (userId: string) => `ziddi_fundraiser_draft_v1_${userId}`

export function readDraft(userId: string): FundraiserForm | null {
  try {
    const raw = window.localStorage.getItem(draftKey(userId))
    return raw ? { ...EMPTY_FORM, ...JSON.parse(raw) } : null
  } catch {
    return null
  }
}
export function writeDraft(userId: string, form: FundraiserForm) {
  try { window.localStorage.setItem(draftKey(userId), JSON.stringify(form)) } catch { /* storage unavailable */ }
}
export function clearDraft(userId: string) {
  try { window.localStorage.removeItem(draftKey(userId)) } catch { /* storage unavailable */ }
}

// ── Sending ─────────────────────────────────────────────────────────────────
/**
 * The text shown on the fundraiser page. POST /campaigns has no field for the beneficiary, the
 * current situation or the use of funds (it drops them), so they are written into the description,
 * where both the reviewer and donors read them.
 */
export function buildDescription(form: FundraiserForm): string {
  const relation = form.relation && form.relation !== 'other' ? ` (${relationLabel(form.relation).toLowerCase()})` : ''
  const place = [form.locality.trim(), form.city.trim()].filter(Boolean).join(', ')
  const sections = [
    form.story.trim(),
    `Who this is for\n${form.beneficiaryName.trim()}${relation}${place ? `, ${place}` : ''}`,
    form.currentSituation.trim() && `Current situation\n${form.currentSituation.trim()}`,
    form.fundsUsage.trim() && `How the money will be used\n${form.fundsUsage.trim()}`,
  ]
  return sections.filter(Boolean).join('\n\n')
}

/** What has already reached the server, so "Try again" carries on instead of starting over. */
export interface SendProgress {
  urls: Map<File, string>
  attached: Set<File>
  fundraiserId?: string
}
export const newProgress = (): SendProgress => ({ urls: new Map(), attached: new Set() })

/**
 * Uploads every file first, then creates the fundraiser, then attaches the files to it. A failed
 * upload therefore leaves nothing half-made. Throws on the first failure.
 */
export async function sendFundraiser(
  form: FundraiserForm, images: File[], documents: File[], categories: FundraiserCategory[], projects: Project[],
  progress: SendProgress, onStatus: (message: string) => void,
): Promise<void> {
  const files = [...images, ...documents]
  for (const [i, file] of Array.from(files.entries())) {
    if (progress.urls.has(file)) continue
    onStatus(`Uploading file ${i + 1} of ${files.length}`)
    let url: string | undefined
    try {
      url = (await fundraiserService.uploadMedia(file, 'fundraisers')).data?.url
    } catch (err: any) {
      throw Object.assign(new Error(`${file.name} could not be uploaded. ${err.message || ''}`.trim()), { status: err.status })
    }
    if (!url) throw new Error(`${file.name} could not be uploaded.`)
    progress.urls.set(file, url)
  }

  if (!progress.fundraiserId) {
    onStatus('Creating your fundraiser')
    const title = form.title.trim()
    const project = projects.find(p => p.id === form.projectId)
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const result = await fundraiserService.createFundraiser({
      title,
      // The time keeps two fundraisers with the same title apart.
      slug: `${slug || 'fundraiser'}-${Date.now().toString(36)}`,
      short_description: form.shortDescription.trim(),
      description: buildDescription(form),
      goal_amount: Number(form.goal),
      project_id: form.projectId,
      category_id: categories.find(c => c.name === project?.name)?.id || '',
      cover_image_url: progress.urls.get(images[0]),
      start_date: localDate(),
      end_date: form.neededBy || undefined,
      is_urgent: form.isUrgent,
      is_featured: form.isFeatured,
      is_zakat_eligible: form.isZakat,
      is_sadaqah_eligible: form.isSadaqah,
      is_lillah_eligible: form.isLillah,
      is_interest_eligible: form.isInterest,
    })
    if (!result.data?.id) throw new Error('The fundraiser could not be created.')
    progress.fundraiserId = result.data.id
  }

  const id = progress.fundraiserId as string
  onStatus('Adding your photos and documents')
  for (const [i, file] of Array.from(files.entries())) {
    if (progress.attached.has(file)) continue
    const url = progress.urls.get(file) as string
    if (i < images.length) {
      await fundraiserService.addFundraiserImages(id, { image_url: url, alt_text: i === 0 ? 'Cover photo' : `Photo ${i + 1}`, display_order: i })
    } else {
      await fundraiserService.addFundraiserDocuments(id, { document_type: 'evidence', file_url: url, file_name: file.name })
    }
    progress.attached.add(file)
  }
}
