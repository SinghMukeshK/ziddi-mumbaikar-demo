'use client'

import { useState } from 'react'
import { fundraiserService, FundraiserDocument } from '@/services/fundraiser.service'

export const DONOR_DOCUMENT_REMINDER = 'Before you tick a document, check that Aadhaar, PAN, bank account and phone numbers are covered. Keep ID proofs and full medical reports private.'

interface Props {
  fundraiserId: string
  document: FundraiserDocument
  onChange: (document: FundraiserDocument) => void
}

/** The team's choice of which supporting documents donors see. Unticked documents stay private. */
export default function DonorDocumentTick({ fundraiserId, document, onChange }: Props) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async (show: boolean) => {
    setSaving(true)
    setError('')
    try {
      const res = await fundraiserService.setDocumentVisibility(fundraiserId, document.id, show)
      onChange({ ...document, ...res.data })
    } catch (err: any) {
      setError(err.status === 403 ? 'You do not have permission to change this.' : 'Could not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <label className="inline-flex items-center gap-2 min-h-[44px] text-sm text-gray-900 cursor-pointer">
        <input
          type="checkbox"
          className="w-5 h-5 accent-primary-600"
          checked={!!document.show_to_donors}
          disabled={saving}
          onChange={e => save(e.target.checked)}
          aria-label={`Show ${document.file_name || 'document'} to donors`}
        />
        Show to donors
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  )
}
