import { useEffect, useRef, useState } from 'react'
import {
  chatWithDocuments,
  deleteRagConversation,
  deleteRagDocument,
  getRagConversation,
  getRagConversations,
  getRagDocuments,
  uploadRagDocument,
} from '../services/ragApi.js'
import AppHeader from './AppHeader.jsx'
import Spinner from './Spinner.jsx'
import {
  actionSecondary,
  loadingInline,
  statusAlert,
  statusError,
  statusSuccess,
  surfaceInset,
  textMuted,
  textPrimary,
} from './uiClasses.js'

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['pdf', 'docx']

function renderInlineFormatting(text, keyPrefix) {
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g)

  return parts.filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (
      (part.startsWith('**') && part.endsWith('**')) ||
      (part.startsWith('__') && part.endsWith('__'))
    ) {
      return <strong key={key}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={key}
          className="rounded bg-white px-1 py-0.5 font-mono text-[0.92em] text-zinc-900 dark:bg-zinc-900 dark:text-zinc-50"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    if (
      (part.startsWith('*') && part.endsWith('*')) ||
      (part.startsWith('_') && part.endsWith('_'))
    ) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    return part
  })
}

function renderAssistantContent(content) {
  const lines = content.split(/\r?\n/)
  const blocks = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    const trimmedLine = line.trim()

    if (!trimmedLine) {
      index += 1
      continue
    }

    if (trimmedLine.startsWith('```')) {
      const codeLines = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      if (index < lines.length) {
        index += 1
      }
      blocks.push(
        <pre
          key={`code-${index}`}
          className="my-3 overflow-x-auto rounded-lg border border-zinc-200 bg-white p-3 font-mono text-[11px] leading-6 dark:border-zinc-700 dark:bg-zinc-900"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    const heading = trimmedLine.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      const HeadingTag = `h${heading[1].length}`
      const headingSizes = {
        1: 'text-lg',
        2: 'text-base',
        3: 'text-sm',
      }
      blocks.push(
        <HeadingTag
          key={`heading-${index}`}
          className={`mt-4 mb-2 font-semibold leading-snug text-zinc-900 first:mt-0 dark:text-zinc-50 ${headingSizes[heading[1].length]}`}
        >
          {renderInlineFormatting(heading[2], `heading-${index}`)}
        </HeadingTag>,
      )
      index += 1
      continue
    }

    if (/^(?:[-*_]\s*){3,}$/.test(trimmedLine)) {
      blocks.push(
        <hr key={`rule-${index}`} className="my-3 border-zinc-200 dark:border-zinc-700" />,
      )
      index += 1
      continue
    }

    if (/^\s*>/.test(line)) {
      const quoteLines = []
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, '').trim())
        index += 1
      }
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="my-3 border-l-2 border-zinc-300 pl-3 text-zinc-500 dark:border-zinc-600 dark:text-zinc-400"
        >
          {quoteLines.map((quoteLine, quoteIndex) => (
            <p key={`quote-line-${quoteIndex}`} className="my-1">
              {renderInlineFormatting(quoteLine, `quote-${index}-${quoteIndex}`)}
            </p>
          ))}
        </blockquote>,
      )
      continue
    }

    const listItem = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.+)$/)
    if (listItem) {
      const ordered = /^\d/.test(listItem[2])
      const items = []
      while (index < lines.length) {
        const item = lines[index].match(/^(\s*)([-*+]|\d+[.)])\s+(.+)$/)
        if (!item || /^\d/.test(item[2]) !== ordered) {
          break
        }
        const indentation = item[1].replace(/\t/g, '  ').length
        items.push({
          text: item[3],
          indent: Math.min(5, Math.floor(indentation / 2)),
          key: index,
        })
        index += 1
      }
      const ListTag = ordered ? 'ol' : 'ul'
      blocks.push(
        <ListTag
          key={`list-${items[0].key}`}
          className={`my-3 space-y-1.5 pl-5 ${
            ordered ? 'list-decimal' : 'list-disc'
          } marker:text-zinc-500 dark:marker:text-zinc-400`}
        >
          {items.map((item) => (
            <li
              key={`item-${item.key}`}
              className="pl-1"
              style={{ marginLeft: `${item.indent * 12}px` }}
            >
              {renderInlineFormatting(item.text, `item-${item.key}`)}
            </li>
          ))}
        </ListTag>,
      )
      continue
    }

    const paragraph = []
    while (index < lines.length && lines[index].trim()) {
      if (
        index > 0 &&
        /^(?:```|#{1,3}\s|>\s?|[-*+]\s+|\d+[.)]\s+|(?:[-*_]\s*){3,}$)/.test(
          lines[index].trim(),
        )
      ) {
        break
      }
      paragraph.push(lines[index].trim())
      index += 1
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="my-2 first:mt-0 last:mb-0">
        {renderInlineFormatting(paragraph.join(' '), `paragraph-${index}`)}
      </p>,
    )
  }

  return <div className="break-words">{blocks}</div>
}

function createWelcomeMessage(fullName) {
  const firstName = fullName.trim().split(/\s+/)[0] || 'there'
  return {
    id: 'welcome',
    role: 'assistant',
    content: `Hi ${firstName}! I'm your document assistant. Upload a PDF or DOCX, then ask a question. I'll answer from your files and cite the sources I use.`,
  }
}

function Chatbot({ user }) {
  const [documents, setDocuments] = useState([])
  const [conversations, setConversations] = useState([])
  const [isHistoryOpen, setIsHistoryOpen] = useState(true)
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [messages, setMessages] = useState(() => [
    createWelcomeMessage(user.full_name),
  ])
  const [question, setQuestion] = useState('')
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true)
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [loadingConversationId, setLoadingConversationId] = useState(null)
  const [deletingConversationId, setDeletingConversationId] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [deletingDocumentId, setDeletingDocumentId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const messagesContainerRef = useRef(null)

  useEffect(() => {
    let isMounted = true

    getRagDocuments()
      .then((result) => {
        if (isMounted) {
          setDocuments(result)
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Your documents could not be loaded.',
          )
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingDocuments(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    getRagConversations()
      .then((result) => {
        if (isMounted) {
          setConversations(result)
        }
      })
      .catch((historyError) => {
        if (isMounted) {
          setError(
            historyError instanceof Error
              ? historyError.message
              : 'Your chat history could not be loaded.',
          )
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingConversations(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    const container = messagesContainerRef.current
    if (!container) {
      return
    }
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, isSending])

  const handleUpload = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''

    if (!file) {
      return
    }

    const extension = file.name.split('.').pop()?.toLowerCase()
    if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
      setError('Choose a PDF or DOCX document.')
      setNotice('')
      return
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      setError('The document must be 10 MB or smaller.')
      setNotice('')
      return
    }

    setError('')
    setNotice('')
    setIsUploading(true)
    try {
      const uploaded = await uploadRagDocument(file)
      setDocuments((current) => [
        ...current.filter((document) => document.document_id !== uploaded.document_id),
        {
          document_id: uploaded.document_id,
          filename: uploaded.filename,
        },
      ])
      setNotice(`${uploaded.filename} is ready to use in chat.`)
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'The document could not be uploaded.',
      )
    } finally {
      setIsUploading(false)
    }
  }

  const handleDelete = async (document) => {
    setError('')
    setNotice('')
    setDeletingDocumentId(document.document_id)
    try {
      await deleteRagDocument(document.document_id)
      setDocuments((current) =>
        current.filter((item) => item.document_id !== document.document_id),
      )
      setNotice(`${document.filename} was removed.`)
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'The document could not be deleted.',
      )
    } finally {
      setDeletingDocumentId(null)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedQuestion = question.trim()
    if (!trimmedQuestion || isSending) {
      return
    }

    const pendingUserMessageId = `${Date.now()}-user`
    setError('')
    setNotice('')
    setQuestion('')
    setMessages((current) => [
      ...current,
      {
        id: pendingUserMessageId,
        role: 'user',
        content: trimmedQuestion,
      },
    ])
    setIsSending(true)
    try {
      const result = await chatWithDocuments(
        trimmedQuestion,
        activeConversationId,
      )
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: result.answer,
          sources: Array.isArray(result.sources) ? result.sources : [],
        },
      ])
      setActiveConversationId(result.conversation_id)
      try {
        setConversations(await getRagConversations())
      } catch (historyError) {
        setError(
          historyError instanceof Error
            ? `Your reply was saved, but chat history could not be refreshed: ${historyError.message}`
            : 'Your reply was saved, but chat history could not be refreshed.',
        )
      }
    } catch (chatError) {
      setMessages((current) =>
        current.filter((message) => message.id !== pendingUserMessageId),
      )
      setQuestion(trimmedQuestion)
      setError(
        chatError instanceof Error
          ? chatError.message
          : 'Your question could not be answered.',
      )
    } finally {
      setIsSending(false)
    }
  }

  const handleNewChat = () => {
    if (isSending || loadingConversationId !== null) {
      return
    }

    setActiveConversationId(null)
    setMessages([createWelcomeMessage(user.full_name)])
    setQuestion('')
    setError('')
    setNotice('')
  }

  const handleSelectConversation = async (conversationId) => {
    if (
      conversationId === activeConversationId ||
      loadingConversationId !== null ||
      isSending
    ) {
      return
    }

    setError('')
    setNotice('')
    setLoadingConversationId(conversationId)
    try {
      const conversation = await getRagConversation(conversationId)
      setActiveConversationId(conversation.id)
      setQuestion('')
      setMessages(
        conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          sources: message.sources,
        })),
      )
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'This conversation could not be loaded.',
      )
    } finally {
      setLoadingConversationId(null)
    }
  }

  const handleDeleteConversation = async (conversation) => {
    if (
      isSending ||
      loadingConversationId !== null ||
      deletingConversationId !== null ||
      !window.confirm(`Delete "${conversation.title}"? This cannot be undone.`)
    ) {
      return
    }

    setError('')
    setNotice('')
    setDeletingConversationId(conversation.id)
    try {
      await deleteRagConversation(conversation.id)
      setConversations((current) =>
        current.filter((item) => item.id !== conversation.id),
      )
      if (activeConversationId === conversation.id) {
        setActiveConversationId(null)
        setMessages([createWelcomeMessage(user.full_name)])
        setQuestion('')
      }
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'This conversation could not be deleted.',
      )
    } finally {
      setDeletingConversationId(null)
    }
  }

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-zinc-50 text-[13px] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <AppHeader />
      <main className="flex min-h-0 w-full flex-1 flex-col px-2.5 pt-2 pb-2.5 sm:px-4 sm:pt-3 sm:pb-4">
        {(error || notice) && (
          <div className="mb-2 grid flex-none gap-1.5">
            {error && (
              <p role="alert" className={`${statusAlert} ${statusError} px-2.5 py-2`}>
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className={`${statusAlert} ${statusSuccess} px-2.5 py-2`}>
                {notice}
              </p>
            )}
          </div>
        )}

        <div
          className={`grid min-h-0 flex-1 gap-2 sm:gap-2.5 ${
            isHistoryOpen
              ? 'grid-cols-1 grid-rows-[104px_minmax(0,1fr)_108px] short-mobile:grid-rows-[78px_minmax(0,1fr)_82px] md:grid-cols-[210px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)_116px] lg:grid-cols-[230px_minmax(0,1fr)_250px] lg:grid-rows-1 xl:grid-cols-[280px_minmax(0,1fr)_320px]'
              : 'grid-cols-1 grid-rows-[minmax(0,1fr)_108px] short-mobile:grid-rows-[minmax(0,1fr)_82px] md:grid-rows-[minmax(0,1fr)_116px] lg:grid-cols-[minmax(0,1fr)_250px] lg:grid-rows-1 xl:grid-cols-[minmax(0,1fr)_320px]'
          }`}
        >
          <aside
            id="chat-history-panel"
            className={`${isHistoryOpen ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-white/2`}
          >
            <div className="flex min-h-12 items-center justify-between gap-2 border-b border-zinc-200 px-3 short-mobile:min-h-8.5 dark:border-zinc-700">
              <h2 className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-50">History</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={
                    loadingConversationId !== null ||
                    deletingConversationId !== null ||
                    isSending
                  }
                  className="inline-flex min-h-8 items-center justify-center rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 text-[10px] font-semibold leading-none text-zinc-50 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                >
                  New chat
                </button>
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  aria-label="Close chat history"
                  title="Close chat history"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-transparent bg-transparent text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m12 4.5-5.5 5.5 5.5 5.5"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              {isLoadingConversations ? (
                <div role="status" className="space-y-1.5 px-1 py-1">
                  <span className="sr-only">Loading history...</span>
                  {['w-3/4', 'w-11/12', 'w-2/3', 'w-5/6', 'w-3/5'].map(
                    (width, index) => (
                      <div
                        key={index}
                        aria-hidden="true"
                        className="flex min-h-8.5 items-center rounded-md px-2"
                      >
                        <div
                          className={`h-2.5 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70 ${width}`}
                        />
                      </div>
                    ),
                  )}
                </div>
              ) : conversations.length === 0 ? (
                <p className={`px-2 py-3 text-xs leading-5 ${textMuted}`}>
                  Your saved conversations will appear here.
                </p>
              ) : (
                <ul className="space-y-1">
                  {conversations.map((conversation) => (
                    <li
                      key={conversation.id}
                      className={`flex min-h-8.5 items-center gap-1 rounded-md pl-2 text-zinc-900 hover:bg-zinc-100 dark:text-zinc-50 dark:hover:bg-zinc-800 ${
                        activeConversationId === conversation.id ? 'bg-zinc-100 dark:bg-zinc-800' : ''
                      } ${
                        loadingConversationId === conversation.id
                          ? 'animate-pulse opacity-60'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectConversation(conversation.id)}
                        disabled={
                          loadingConversationId !== null ||
                          deletingConversationId !== null ||
                          isSending
                        }
                        aria-current={
                          activeConversationId === conversation.id
                            ? 'page'
                            : undefined
                        }
                        aria-busy={loadingConversationId === conversation.id}
                        className={`min-w-0 flex-1 truncate border-0 bg-transparent py-2 text-left text-[10px] text-inherit focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 disabled:cursor-not-allowed dark:focus-visible:outline-zinc-50 ${
                          activeConversationId === conversation.id ? 'font-semibold' : ''
                        }`}
                      >
                        {conversation.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConversation(conversation)}
                        disabled={
                          deletingConversationId !== null ||
                          loadingConversationId !== null ||
                          isSending
                        }
                        aria-label={`Delete chat: ${conversation.title}`}
                        title="Delete chat"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-md border-0 bg-transparent text-zinc-500 hover:bg-white hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 disabled:cursor-not-allowed dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
                        aria-busy={deletingConversationId === conversation.id}
                      >
                        {deletingConversationId === conversation.id ? (
                          <Spinner className="h-3 w-3 border-[1.5px]" />
                        ) : (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            className="h-4 w-4"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M4.5 6h11m-9.5 0 .6 10h5.8l.6-10M8 6V4.5h4V6m-3 3v4m2-4v4"
                            />
                          </svg>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-white/2">
            <div className="flex min-h-13 items-center justify-between gap-2.5 border-b border-zinc-200 px-2.5 py-2 sm:px-3.5 dark:border-zinc-700">
              <div>
                <h2 className="m-0 text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                  {activeConversationId ? 'Conversation' : 'New conversation'}
                </h2>
                <p className="mt-0.5 mb-0 hidden text-[9px] text-zinc-500 sm:block dark:text-zinc-400">Answers reference your uploaded files when available.</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isSending && (
                  <span
                    role="status"
                    className="inline-flex h-6 items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <span className="sr-only">Thinking</span>
                    <span aria-hidden="true" className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:0ms] dark:bg-zinc-400" />
                    <span aria-hidden="true" className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:150ms] dark:bg-zinc-400" />
                    <span aria-hidden="true" className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-500 [animation-delay:300ms] dark:bg-zinc-400" />
                  </span>
                )}
                {!isHistoryOpen && (
                  <button
                    type="button"
                    onClick={() => setIsHistoryOpen(true)}
                    aria-label="Open chat history"
                    aria-expanded={false}
                    aria-controls="chat-history-panel"
                    title="Show history"
                    className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 text-[10px] font-semibold leading-none text-zinc-900 transition hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.5 5.5h13m-13 4.5h13m-13 4.5h13"
                      />
                    </svg>
                    <span className="hidden sm:inline">Show history</span>
                  </button>
                )}
              </div>
            </div>

            <div
              ref={messagesContainerRef}
              aria-live="polite"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 sm:px-5 sm:py-4 lg:px-6"
            >
              {loadingConversationId !== null ? (
                <div role="status" className="space-y-4">
                  <span className="sr-only">Loading conversation...</span>
                  <div className="flex justify-end" aria-hidden="true">
                    <div className="w-2/5 max-w-xs space-y-2 rounded-xl rounded-tr-sm border border-zinc-200 bg-white p-3.5 dark:border-zinc-700 dark:bg-zinc-900">
                      <div className="h-2.5 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                    </div>
                  </div>
                  <div className="flex gap-2" aria-hidden="true">
                    <div className="h-6 w-6 shrink-0 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700/70" />
                    <div className="w-3/4 max-w-xl space-y-2 rounded-xl rounded-tl-sm border border-zinc-200 bg-zinc-100 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                      <div className="h-2.5 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                      <div className="h-2.5 w-5/6 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                      <div className="h-2.5 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                    </div>
                  </div>
                  <div className="flex justify-end" aria-hidden="true">
                    <div className="w-1/3 max-w-xs space-y-2 rounded-xl rounded-tr-sm border border-zinc-200 bg-white p-3.5 dark:border-zinc-700 dark:bg-zinc-900">
                      <div className="h-2.5 w-4/5 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                    </div>
                  </div>
                  <div className="flex gap-2" aria-hidden="true">
                    <div className="h-6 w-6 shrink-0 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700/70" />
                    <div className="w-2/3 max-w-lg space-y-2 rounded-xl rounded-tl-sm border border-zinc-200 bg-zinc-100 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                      <div className="h-2.5 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                      <div className="h-2.5 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                    </div>
                  </div>
                </div>
              ) : (
                <>
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`mb-3.5 flex gap-2 ${message.role === 'user' ? 'justify-end' : ''}`}
                >
                  {message.role !== 'user' && (
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                        <path
                          d="M5 17.5 9.2 6l3.1 8.3 2-5.3 4.7 8.5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  )}
                  <div className={`max-w-[94%] rounded-xl border border-zinc-200 px-3 py-2.5 text-[13px] leading-relaxed text-zinc-900 sm:max-w-[min(90%,760px)] sm:px-4 sm:py-3 dark:border-zinc-800 dark:text-zinc-50 ${
                    message.role === 'user'
                      ? 'whitespace-pre-wrap rounded-tr-sm bg-white dark:bg-zinc-900'
                      : 'rounded-tl-sm bg-zinc-100 dark:bg-zinc-900'
                  }`}>
                    {message.role === 'user'
                      ? message.content
                      : renderAssistantContent(message.content)}
                    {message.sources?.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-zinc-200 pt-2 text-[9px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                        <strong className="mr-0.5 text-[9px] font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
                          Sources
                        </strong>
                        <ul className="flex min-w-0 flex-wrap gap-1">
                          {message.sources.map((source, index) => (
                            <li
                              key={`${source.filename}-${source.page}-${index}`}
                              className="inline-flex max-w-full items-center gap-1 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[9px] leading-4 dark:border-zinc-700 dark:bg-zinc-900"
                            >
                              <span
                                className="max-w-56 truncate font-medium text-zinc-700 dark:text-zinc-200"
                                title={source.filename}
                              >
                                {source.filename}
                              </span>
                              {source.page != null && (
                                <span className="shrink-0 text-[8px] text-zinc-500 dark:text-zinc-400">
                                  · p. {source.page}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {messages.length === 1 && (
                <div className="flex min-h-44 flex-col items-center justify-center p-4 text-center">
                  <div className="mb-3.5 grid h-8.5 w-8.5 place-items-center rounded-lg border border-zinc-200 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-6 w-6"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-8 6 3.2-3H18a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v11a3 3 0 0 0 2 2.8Z" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {documents.length
                      ? 'Ask your first question'
                      : 'Upload a document to get started'}
                  </p>
                  <p className={`mt-1 max-w-sm text-xs leading-6 ${textMuted}`}>
                    {documents.length
                      ? 'Your assistant will look for answers in your uploaded files.'
                      : 'Add a PDF or DOCX file using the document panel, then ask about its contents.'}
                  </p>
                </div>
              )}
              {isSending && (
                <article role="status" className="mb-3.5 flex gap-2">
                  <span className="sr-only">
                    Searching your documents and preparing an answer...
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                      <path
                        d="M5 17.5 9.2 6l3.1 8.3 2-5.3 4.7 8.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div
                    aria-hidden="true"
                    className="inline-flex items-center gap-1.5 rounded-xl rounded-tl-sm border border-zinc-200 bg-zinc-100 px-4 py-3.5 dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:0ms] dark:bg-zinc-500" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:150ms] dark:bg-zinc-500" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:300ms] dark:bg-zinc-500" />
                  </div>
                </article>
              )}
                </>
              )}
            </div>

            <form onSubmit={handleSubmit} className="flex-none border-t border-zinc-200 px-3 pt-2.5 pb-2 dark:border-zinc-800">
              <label htmlFor="rag-question" className="sr-only">
                Ask a question about your documents
              </label>
              <div className="flex items-end gap-2 rounded-lg border border-zinc-300 bg-white p-1.5 transition-colors focus-within:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:focus-within:border-zinc-50">
                <textarea
                  id="rag-question"
                  rows={2}
                  maxLength={5000}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ask a question about your documents..."
                  disabled={isSending || loadingConversationId !== null}
                  className="max-h-9 min-h-9 w-full flex-1 resize-none border-0 bg-transparent px-2 py-2 text-[11px] leading-normal text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
                />
                <button
                  type="submit"
                  disabled={
                    !question.trim() ||
                    isSending ||
                    loadingConversationId !== null
                  }
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-md border-0 bg-zinc-900 text-zinc-50 transition-opacity hover:enabled:opacity-80 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-zinc-50 dark:text-zinc-950"
                >
                  <span className="sr-only">{isSending ? 'Asking...' : 'Ask'}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                  >
                    <path d="M2.4 2.2a.75.75 0 0 1 .8-.1l14 7a1 1 0 0 1 0 1.8l-14 7a.75.75 0 0 1-1.08-.84l1.2-5.3a.75.75 0 0 1 .57-.56L10 10l-7.18-1.2a.75.75 0 0 1-.57-.56l-1.2-5.3a.75.75 0 0 1 1.35-.74Z" />
                  </svg>
                </button>
              </div>
              <p className={`mt-1 mr-px mb-0 text-right text-[9px] ${textMuted}`}>
                {question.length}/5000
              </p>
            </form>
          </section>

          <aside className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white md:col-span-full lg:col-auto dark:border-zinc-800 dark:bg-white/2">
            <div className="flex min-h-9.5 items-center justify-between gap-2 border-b border-zinc-200 px-3 md:min-h-10 lg:min-h-12 short-mobile:min-h-8.5 dark:border-zinc-700">
              <div>
                <h2 className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-50">Your documents</h2>
                <p className={`mt-1 hidden text-[10px] md:block ${textMuted}`}>
                  PDF or DOCX · up to 10 MB
                </p>
              </div>
              <label
                className={`${actionSecondary} min-h-8 shrink-0 cursor-pointer px-2.5 text-[10px] ${
                  isUploading
                    ? 'pointer-events-none animate-pulse opacity-60'
                    : ''
                }`}
              >
                {isUploading ? (
                  <span aria-live="polite">Uploading</span>
                ) : (
                  'Add file'
                )}
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleUpload}
                  disabled={isUploading}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-contain p-1.5 md:overflow-x-hidden md:overflow-y-auto lg:p-2 short-mobile:px-1.5 short-mobile:py-1">
              {isLoadingDocuments ? (
                <div
                  role="status"
                  className="flex gap-1.5 md:grid md:grid-cols-3 md:gap-2 lg:grid-cols-1"
                >
                  <span className="sr-only">Loading documents...</span>
                  {[0, 1, 2].map((index) => (
                    <div
                      key={index}
                      aria-hidden="true"
                      className="flex min-w-48 gap-2 rounded-lg border border-zinc-200 bg-white p-2 md:min-w-0 dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <span className="h-6.5 w-6.5 shrink-0 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-700/70" />
                      <div className="min-w-0 flex-1 space-y-2 py-0.5">
                        <div className="h-2.5 w-4/5 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                        <div className="h-2 w-12 animate-pulse rounded bg-zinc-200/80 dark:bg-zinc-700/50" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : documents.length === 0 && !isUploading ? (
                <p className={`${surfaceInset} p-3 text-xs leading-5 ${textMuted}`}>
                  No documents uploaded yet.
                </p>
              ) : (
                <ul className="flex gap-1.5 md:grid md:grid-cols-3 md:gap-2 lg:grid-cols-1">
                  {isUploading && (
                    <li
                      role="status"
                      className="flex min-w-48 gap-2 rounded-lg border border-zinc-200 bg-white p-2 md:min-w-0 dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <span className="sr-only">Uploading document...</span>
                      <span
                        aria-hidden="true"
                        className="h-6.5 w-6.5 shrink-0 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-700/70"
                      />
                      <div aria-hidden="true" className="min-w-0 flex-1 space-y-2 py-0.5">
                        <div className="h-2.5 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700/70" />
                        <div className="h-2 w-14 animate-pulse rounded bg-zinc-200/80 dark:bg-zinc-700/50" />
                      </div>
                    </li>
                  )}
                  {documents.map((document) => (
                    <li
                      key={document.document_id}
                      className="flex min-w-48 gap-2 rounded-lg border border-zinc-200 bg-white p-2 hover:border-zinc-300 md:min-w-0 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
                    >
                      <span className="grid h-6.5 w-6.5 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                        >
                          <path d="M7 3.75h6.5L19 9.25v10A1.75 1.75 0 0 1 17.25 21h-10A1.75 1.75 0 0 1 5.5 19.25v-13.75A1.75 1.75 0 0 1 7.25 3.75ZM13 4v5.5h5.5M8.5 13h7m-7 3.5h7" />
                        </svg>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`wrap-break-word text-[11px] font-semibold ${textPrimary}`}>
                          {document.filename}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleDelete(document)}
                          disabled={deletingDocumentId !== null}
                          className="mt-1 text-[10px] font-semibold text-red-800 hover:opacity-80 focus:outline-none focus-visible:underline disabled:cursor-wait disabled:opacity-60 dark:text-red-400"
                        >
                          {deletingDocumentId === document.document_id ? (
                            <span className={loadingInline}>
                              <Spinner className="h-3 w-3 border-[1.5px]" />
                              Removing...
                            </span>
                          ) : (
                            'Remove'
                          )}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default Chatbot
