import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import StartFundraiser from './StartFundraiser'

export const metadata: Metadata = {
  title: 'Start a Fundraiser | Ziddi Mumbaikar',
  description: 'Raise money for treatment, education or another need in Mumbai. See what you need, then send your fundraiser to the Ziddi Mumbaikar team for review.',
}

export default function StartFundraiserPage() {
  return (
    <>
      <StartFundraiser />
      <Footer />
    </>
  )
}
