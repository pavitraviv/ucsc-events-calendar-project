import PageHeader from '@/app/PageHeader'

export default function RequestPage() {
  return (
    <>
      <PageHeader />
      <main className="mx-auto max-w-3xl w-full p-4">
        <iframe
          src="https://docs.google.com/forms/d/e/1FAIpQLSdy8rPlhFkhfk-FId9TgluezrEnDpI_7Ah2XHZUZLuXZkI6SQ/viewform?usp=dialog&embedded=true"
          title="Event request form"
          className="block w-full h-[1600px] border-0"
        >
          Loading…
        </iframe>
      </main>
    </>
  )
}
