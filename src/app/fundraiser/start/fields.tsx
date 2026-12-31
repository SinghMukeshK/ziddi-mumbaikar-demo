import React from 'react'
import { AlertCircle } from 'lucide-react'

export const inputCls = (error?: string) =>
  `w-full px-4 py-3 text-base bg-white border rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-colors ${error
    ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
    : 'border-gray-300 focus:border-primary-500 focus:ring-primary-200'}`

export const primaryBtn = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500'
export const secondaryBtn = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500'

export function ErrorText({ id, children }: { id?: string; children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p id={id} className="mt-1.5 text-sm text-red-700 flex items-start gap-1.5">
      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

/** Label, help line, counter and error around one input; ties them together for screen readers. */
export function Field({ id, label, optional, help, error, count, children }: {
  id: string
  label: string
  optional?: boolean
  help?: string
  error?: string
  count?: string
  children: React.ReactElement
}) {
  const described = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gray-800">
        {label}
        {optional && <span className="font-normal text-gray-500"> (optional)</span>}
      </label>
      {help && <p id={`${id}-help`} className="text-sm text-gray-600 mt-0.5">{help}</p>}
      <div className="mt-2">
        {React.cloneElement(children, { id, name: id, 'aria-invalid': !!error, 'aria-describedby': described, className: inputCls(error) })}
      </div>
      {count && !error && <p className="mt-1.5 text-sm text-gray-500 text-right">{count}</p>}
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  )
}

export function Checkbox({ id, label, help, checked, onChange }: {
  id: string
  label: React.ReactNode
  help?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 cursor-pointer">
      <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 flex-shrink-0 accent-primary-600" />
      <span className="text-sm text-gray-800">
        <span className="font-semibold">{label}</span>
        {help && <span className="block text-gray-600">{help}</span>}
      </span>
    </label>
  )
}
