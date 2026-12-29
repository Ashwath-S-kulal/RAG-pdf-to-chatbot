import AppHeader from './AppHeader.jsx'
import AppLogo from './AppLogo.jsx'
import {
  actionPrimary,
  actionSecondary,
  eyebrow,
  statusAlert,
  statusError,
  surfaceInset,
} from './uiClasses.js'

const pipelineSteps = [
  {
    number: '01',
    title: 'Upload & validate',
    detail: 'PDF / DOCX · max 10 MB',
    description:
      'Files are checked for extension, content presence, and binary signature (%PDF- or PK) before processing inside a temporary sandbox file.',
  },
  {
    number: '02',
    title: 'Extract text by page',
    detail: 'PyMuPDF · python-docx',
    description:
      'PDFs are parsed page by page with PyMuPDF so real page numbers stay attached to every passage. Word files are read via python-docx.',
  },
  {
    number: '03',
    title: 'Chunk with overlap',
    detail: '1,000 chars · 200 overlap',
    description:
      'A lightweight native Python splitter breaks long text into overlapping chunks along paragraphs, lines, and sentences so context is never cut in half.',
  },
  {
    number: '04',
    title: 'Embed & index privately',
    detail: 'gemini-embedding-001 · Supabase',
    description:
      'Normalized 768-dim Gemini embeddings are stored in Supabase pgvector alongside user_id, document_id, filename, and page metadata for isolated retrieval.',
  },
  {
    number: '05',
    title: 'Retrieve, answer & cite',
    detail: 'Top 5 chunks · Groq API',
    description:
      'Each question runs a user-filtered semantic search. Groq answers strictly from retrieved text and returns only the exact sources it actually used.',
  },
]

const specs = [
  { label: 'Supported formats', value: 'PDF & DOCX', note: 'Up to 10 MB per file' },
  { label: 'Chunk strategy', value: '1,000 / 200', note: 'Size / character overlap' },
  { label: 'Retrieval depth', value: 'Top 5', note: 'User-scoped vector matches' },
  { label: 'Generation mode', value: 'Temp 0', note: 'Deterministic, grounded replies' },
]

const techStack = [
  {
    title: 'Frontend',
    items: ['React 19 & Vite', 'Tailwind CSS v4', 'Redux Toolkit', 'React Router'],
  },
  {
    title: 'Backend & Auth',
    items: ['FastAPI', 'SQLAlchemy & MySQL', 'Argon2 hashing', 'Signed session cookies'],
  },
  {
    title: 'RAG Engine',
    items: ['PyMuPDF & python-docx', 'Native Python chunking', 'gemini-embedding-001', 'Supabase pgvector'],
  },
  {
    title: 'AI & Storage',
    items: ['Groq API (REST)', 'Verified source parsing', 'Saved chat history', 'Cloudinary avatars'],
  },
]

const safeguards = [
  {
    title: 'Strict per-user isolation',
    description:
      'Every similarity search, document list, and delete operation is filtered by your authenticated user_id so files and chats stay private to your account.',
  },
  {
    title: 'Verified real citations',
    description:
      'Retrieved chunks are labeled with source IDs. Only the chunks the model actually relies on are deduplicated and shown as filename and page citations.',
  },
  {
    title: 'Prompt-injection defense',
    description:
      'Uploaded documents are treated strictly as untrusted data, preventing instructions hidden inside a PDF or DOCX from hijacking the assistant.',
  },
  {
    title: 'Smart greeting handling',
    description:
      'Simple greetings and pleasantries reply naturally without triggering unnecessary vector searches or attaching unrelated document sources.',
  },
]

const faqs = [
  {
    q: 'What file types and sizes can I upload?',
    a: 'You can upload readable PDF and DOCX documents up to 10 MB each. Files are validated on the server before text extraction begins.',
  },
  {
    q: 'How does RAGFlow AI know which page to cite?',
    a: 'Every extracted PDF page keeps its page number in vector metadata. During answering, retrieved chunks are assigned temporary source IDs and the backend strips and maps only the IDs the LLM actually cited, removing duplicates.',
  },
  {
    q: 'What happens when I ask something not in my documents?',
    a: 'Because the prompt runs at temperature 0 and forbids inventing facts, the assistant clearly tells you the information is not present in your uploaded files and displays no fake sources.',
  },
  {
    q: 'Can I delete my documents and chat history?',
    a: 'Yes. Deleting a document removes its vector chunks from Supabase pgvector immediately, and deleting a conversation permanently removes that chat thread from your saved history.',
  },
]

function HomePage({
  user,
  onOpenChatbot,
  onSignIn,
  onSignUp,
  logoutError,
}) {
  return (
    <div className="min-h-screen bg-zinc-50 text-[13px] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <AppHeader />

      <main>
        <section className="relative isolate overflow-hidden bg-zinc-50 dark:bg-zinc-950">
          <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto grid min-h-0 w-[calc(100%-30px)] max-w-7xl grid-cols-1 items-center gap-11 py-18 sm:w-[calc(100%-40px)] md:min-h-[520px] md:grid-cols-[0.95fr_1fr] md:py-14 md:pb-16 lg:gap-16">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/80 py-1 pr-2.5 pl-2 text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200">
                <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
                Your private document workspace
              </div>
              <h1 className="m-0 max-w-xl text-4xl font-bold leading-none tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl dark:text-zinc-50">
                Make your documents
                <br />
                <span className="text-zinc-500 dark:text-zinc-400">talk back.</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                A thoughtful AI workspace for the things you already know.
                Upload your files, ask a question, and get answers with sources
                you can trust.
              </p>
              <div className="mt-5.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={user ? onOpenChatbot : onSignUp}
                  className={actionPrimary}
                >
                  {user ? 'Open your workspace' : 'Start exploring'}
                  <span aria-hidden="true">→</span>
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className={actionSecondary}
                  >
                    I already have an account
                  </button>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3.5 text-[10px] text-zinc-500 dark:text-zinc-400" aria-label="Product highlights">
                <span className="inline-flex items-center gap-1.5">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                    <path
                      d="m5 10 3.2 3.2L15.5 6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="10"
                      cy="10"
                      r="8"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                  Answers grounded in your files
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                    <path
                      d="M10 2.5 3.5 5v4.7c0 3.7 2.6 6.4 6.5 7.8 3.9-1.4 6.5-4.1 6.5-7.8V5L10 2.5Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Private by account
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl rounded-2xl border border-zinc-300/70 bg-white/55 p-2 shadow-lg sm:p-3 md:max-w-none dark:border-zinc-600/70 dark:bg-zinc-900/55" aria-label="Example document chat">
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-lg">
                <div className="flex h-10.5 items-center justify-between border-b border-zinc-200 px-3.5 dark:border-zinc-700">
                  <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                    <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                    <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  </div>
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Workspace ready
                  </span>
                </div>
                <div className="grid min-h-64 grid-cols-[0.72fr_1.28fr] gap-2 p-2.5 sm:min-h-72 sm:grid-cols-[0.78fr_1.22fr] sm:gap-3 sm:p-4">
                  <div className={`${surfaceInset} self-start p-2.5 sm:p-3`}>
                    <div className="mb-3 grid h-8 w-8 place-items-center rounded-xl bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-50">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5">
                        <path d="M7 3.75h6.5L19 9.25v10A1.75 1.75 0 0 1 17.25 21h-10A1.75 1.75 0 0 1 5.5 19.25V5.5A1.75 1.75 0 0 1 7.25 3.75Z" />
                        <path d="M13 4v5.5h5.5" />
                      </svg>
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-50">Project-notes.pdf</div>
                    <div className="mt-1 text-[9px] text-zinc-500 dark:text-zinc-400">18 pages · Just now</div>
                    <div className="mt-3.5 grid gap-1.5" aria-hidden="true">
                      <span className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                      <span className="h-1.5 w-4/5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                      <span className="h-1.5 w-11/12 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="max-w-[88%] self-end rounded-lg rounded-br-sm bg-zinc-800 px-2.5 py-2 text-[9px] leading-relaxed text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900">
                      What are the three launch priorities?
                    </div>
                    <div className="rounded-lg rounded-tl-sm border border-zinc-200 bg-zinc-100 p-3 dark:border-zinc-700 dark:bg-zinc-800">
                      <div className="mb-2 text-[9px] font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-50">RAGFlow AI answer</div>
                      <p className="m-0 text-[10px] leading-relaxed text-zinc-700 dark:text-zinc-200">
                        The launch plan prioritizes a simpler onboarding,
                        reliable document search, and clear source citations.
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-[8px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3 w-3 text-zinc-800 dark:text-zinc-50">
                          <path
                            d="M5 3.5h7l4 4v9H5v-13Z"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            strokeLinejoin="round"
                          />
                          <path d="M12 3.5v4h4" stroke="currentColor" strokeWidth="1.3" />
                        </svg>
                        Project-notes.pdf · page 4
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -right-1.5 bottom-5 flex -rotate-2 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-[10px] font-semibold text-zinc-700 shadow-sm sm:-right-3.5 sm:bottom-10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:shadow-lg">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
                    <path
                      d="m4.5 10 3.2 3.2 7.8-7.7"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                Every answer has a source
              </div>
            </div>
          </div>
        </section>

        {user && logoutError && (
          <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
            <p className={`${statusAlert} ${statusError}`} role="alert">
              {logoutError}
            </p>
          </div>
        )}

        <section className="mx-auto w-[calc(100%-30px)] max-w-7xl pt-6 sm:w-[calc(100%-40px)]">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {specs.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div className={eyebrow}>{item.label}</div>
                <div className="mt-1.5 text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {item.value}
                </div>
                <div className="mt-0.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                  {item.note}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto w-[calc(100%-30px)] max-w-7xl py-12 sm:w-[calc(100%-40px)] sm:py-16">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <span className={eyebrow}>How the RAG pipeline works</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              From raw document to cited answer.
            </h2>
            <p className="mx-auto mt-2.5 max-w-lg text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Every uploaded file goes through a structured Retrieval-Augmented
              Generation pipeline so replies stay accurate, fast, and traceable
              back to the exact source page.
            </p>
          </div>
          <div id="features" className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-5">
            {pipelineSteps.map((step) => (
              <article
                className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300 hover:shadow-sm dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-600 dark:hover:shadow-lg"
                key={step.number}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={eyebrow}>Step {step.number}</span>
                </div>
                <h3 className="mt-2 text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">
                  {step.title}
                </h3>
                <span className="mt-1 inline-flex w-fit rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[9px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {step.detail}
                </span>
                <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-[calc(100%-30px)] max-w-7xl pb-12 sm:w-[calc(100%-40px)] sm:pb-16">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className={eyebrow}>Built for trust & privacy</span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                Grounded answers, isolated data.
              </h2>
              <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                RAGFlow AI separates each user&apos;s vector index and chat
                history at the query level, verifying every citation before it
                reaches your screen.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {safeguards.map((item) => (
                  <article
                    key={item.title}
                    className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {item.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
              <span className={eyebrow}>System architecture</span>
              <h3 className="mt-2 text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                Under the hood
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                The actual stack powering ingestion, retrieval, auth, and chat.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {techStack.map((group) => (
                  <div
                    key={group.title}
                    className={`${surfaceInset} p-3`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                      {group.title}
                    </div>
                    <ul className="mt-2 space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-center gap-1.5">
                          <span className="h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-[calc(100%-30px)] max-w-7xl pb-12 sm:w-[calc(100%-40px)] sm:pb-16">
          <div className="mb-6">
            <span className={eyebrow}>Common questions</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
              How it behaves in practice.
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {faqs.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-zinc-200 bg-white p-4 open:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:open:border-zinc-600"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">
                  <span>{item.q}</span>
                  <span className="shrink-0 text-zinc-400 transition group-open:rotate-45 dark:text-zinc-500" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto mb-10 w-[calc(100%-30px)] max-w-7xl overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 p-5 text-zinc-900 sm:mb-14 sm:w-[calc(100%-40px)] sm:p-8 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50">
          <h2 className="m-0 max-w-xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl">Your next useful answer is already in your files.</h2>
          <p className="mt-3 mb-5 max-w-lg text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Bring your notes, reports, and reference documents together in one
            calm workspace.
          </p>
          <button
            type="button"
            onClick={user ? onOpenChatbot : onSignUp}
            className={actionSecondary}
          >
            {user ? 'Go to your workspace' : 'Create your free account'}
            <span aria-hidden="true">→</span>
          </button>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-4 text-[11px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        <div className="mx-auto flex w-[calc(100%-30px)] max-w-7xl flex-col items-start justify-between gap-3 sm:w-[calc(100%-40px)] sm:flex-row sm:items-center">
          <span>* Private document chat · Built for clarity</span>
        </div>
      </footer>
    </div>
  )
}

export default HomePage
