import { notFound } from 'next/navigation'
import EventPreview from './EventPreview'

export default function PreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return <EventPreview />
}
