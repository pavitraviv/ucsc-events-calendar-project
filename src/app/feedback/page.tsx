import PageHeader from '@/app/PageHeader'

export default function FeedbackPage() {
  return (
    <>
      <PageHeader />
      <main className="mx-auto max-w-3xl w-full p-4">
        <iframe
          src="https://docs.google.com/forms/d/e/1FAIpQLSfq7uFB1O1qBosPVgCsEM1vTz4W3fOmhjT_higz5Uy9Dj9FnA/viewform?embedded=true"
          title="Feedback form"
          className="block w-full h-[1600px] border-0"
        >
          Loading…
        </iframe>
      </main>
    </>
  )
}
