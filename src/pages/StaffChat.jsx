// src/pages/StaffChat.jsx
// Chat between managers and supervisors. Supervisors see one thread per
// manager; everyone else has a single thread with the supervisors.
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, API_BASE } from "../lib/api";
import { isSupervisor, roleBadge } from "../lib/roles";
import Layout from "../components/Layout/Layout";
import {
  Avatar,
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingBlock,
  PageHeader,
} from "../components/ui";

const BODY_MAX = 4000;
const THREAD_POLL_MS = 20000;
const MESSAGE_POLL_MS = 10000;

const readManager = () => {
  try {
    return JSON.parse(localStorage.getItem("manager") || "{}");
  } catch {
    return {};
  }
};

const formatTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const lastAt = (t) => (t.last_message?.created_at ? new Date(t.last_message.created_at).getTime() : 0);

// Newest first; threads without messages last, by name
const sortThreads = (threads) =>
  [...threads].sort(
    (a, b) =>
      lastAt(b) - lastAt(a) ||
      String(a.username || "").localeCompare(String(b.username || "")),
  );

async function readError(res, fallback) {
  try {
    const body = await res.json();
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

// Resolves to { threads, error }
async function loadThreads() {
  try {
    const res = await apiFetch(`${API_BASE}/manager/staff-chat/threads`);
    if (!res.ok) {
      return { threads: null, error: await readError(res, "Could not load chats.") };
    }
    const data = await res.json();
    return { threads: Array.isArray(data.threads) ? data.threads : [], error: null };
  } catch (err) {
    console.error("Error loading staff chat threads:", err);
    return { threads: null, error: "Network error. Please try again." };
  }
}

// Resolves to { messages, error }; the server marks them read
async function loadMessages(managerId) {
  try {
    const res = await apiFetch(
      `${API_BASE}/manager/staff-chat/${encodeURIComponent(managerId)}`,
    );
    if (!res.ok) {
      return { messages: null, error: await readError(res, "Could not load messages.") };
    }
    const data = await res.json();
    return { messages: Array.isArray(data.messages) ? data.messages : [], error: null };
  } catch (err) {
    console.error("Error loading staff chat messages:", err);
    return { messages: null, error: "Network error. Please try again." };
  }
}

function ThreadRow({ thread, active, myId, onSelect }) {
  const last = thread.last_message;
  const unread = Number(thread.unread) || 0;
  const name = thread.full_name || thread.username || "Manager";
  return (
    <button
      type="button"
      onClick={() => onSelect(thread.manager_id)}
      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition focus-visible:bg-plum-50 focus-visible:outline-none ${
        active ? "bg-plum-50 shadow-[inset_3px_0_0_#a95f78]" : "hover:bg-plum-50/60"
      }`}
    >
      <Avatar name={name} size="h-9 w-9" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p
            className={`min-w-0 flex-1 truncate text-sm ${
              unread > 0 ? "font-semibold text-gray-900" : "font-medium text-gray-800"
            }`}
          >
            {thread.username}
          </p>
          {last?.created_at && (
            <span className="shrink-0 text-[11px] text-gray-400">
              {formatTime(last.created_at)}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <p
            className={`min-w-0 flex-1 truncate text-xs ${
              unread > 0 ? "text-gray-700" : "text-gray-500"
            }`}
          >
            {last ? (
              <>
                {last.kind === "report" && (
                  <span className="font-semibold text-amber-700">Report: </span>
                )}
                {myId && last.sender_manager_id === myId ? "You: " : ""}
                {last.body}
              </>
            ) : (
              <span className="text-gray-400">No messages yet</span>
            )}
          </p>
          {unread > 0 && (
            <span className="inline-flex min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-gold-400 px-1.5 py-0.5 text-[10px] font-semibold text-plum-950 tabular-nums">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function MessageBubble({ message, showSender }) {
  const mine = Boolean(message.mine);
  const report = message.kind === "report";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[85%] flex-col sm:max-w-[70%] ${mine ? "items-end" : "items-start"}`}>
        {(showSender || report) && (
          <div className="mb-1 flex flex-wrap items-center gap-1.5 px-1">
            {report && <span className="badge badge-amber">Report</span>}
            {showSender && message.sender?.username && (
              <span className="text-[11px] font-medium text-gray-500">
                {message.sender.username}
              </span>
            )}
          </div>
        )}
        <div
          className={`rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap ${
            report
              ? `border-2 border-amber-300 bg-amber-50 text-amber-950 ${mine ? "rounded-br-md" : "rounded-bl-md"}`
              : mine
                ? "rounded-br-md bg-gradient-to-br from-plum-600 to-plum-500 text-white"
                : "rounded-bl-md bg-gray-100 text-gray-900"
          }`}
        >
          {message.body}
        </div>
        <span className="mt-1 px-1 text-[11px] text-gray-400">
          {formatTime(message.created_at)}
          {mine && message.read_at ? " · Read" : ""}
        </span>
      </div>
    </div>
  );
}

export default function StaffChat() {
  const [me] = useState(readManager);
  const supervisor = isSupervisor(me.role);

  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [threadsError, setThreadsError] = useState("");
  const [threadSearch, setThreadSearch] = useState("");

  // Supervisors pick a thread; everyone else uses their own thread
  const [selectedId, setSelectedId] = useState(supervisor ? null : me.id || null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState("");

  const [draft, setDraft] = useState("");
  const [asReport, setAsReport] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const scrollRef = useRef(null);
  const lastCountRef = useRef(0);
  // Thread currently open, and what was last loaded for it
  const openIdRef = useRef(selectedId);
  const loadedRef = useRef({ id: null, count: -1 });

  const fetchThreads = useCallback(
    () =>
      loadThreads().then((result) => {
        setThreadsError(result.error || "");
        if (result.threads) {
          // The open thread is read as soon as its messages load
          setThreads(
            sortThreads(
              result.threads.map((t) =>
                t.manager_id === openIdRef.current ? { ...t, unread: 0 } : t,
              ),
            ),
          );
          if (!supervisor && result.threads[0]?.manager_id) {
            setSelectedId((cur) => cur || result.threads[0].manager_id);
          }
        }
        setThreadsLoading(false);
      }),
    [supervisor],
  );

  const fetchMessages = useCallback((managerId) => {
    if (!managerId) return Promise.resolve();
    return loadMessages(managerId).then((result) => {
      // Ignore answers for a thread that is no longer open
      if (openIdRef.current !== managerId) return;
      setMessagesError(result.error || "");
      if (result.messages) {
        setMessages(result.messages);
        // Loading a thread marks it read; tell the sidebar when something changed
        const loaded = loadedRef.current;
        if (loaded.id !== managerId || loaded.count !== result.messages.length) {
          loadedRef.current = { id: managerId, count: result.messages.length };
          setThreads((prev) =>
            prev.map((t) => (t.manager_id === managerId ? { ...t, unread: 0 } : t)),
          );
          window.dispatchEvent(new CustomEvent("staff-chat-read"));
        }
      }
      setMessagesLoading(false);
    });
  }, []);

  // Thread list: load now, then every 20 s
  useEffect(() => {
    fetchThreads();
    const timer = setInterval(fetchThreads, THREAD_POLL_MS);
    return () => clearInterval(timer);
  }, [fetchThreads]);

  // Open thread: load now, then every 10 s
  useEffect(() => {
    openIdRef.current = selectedId;
    if (!selectedId) return undefined;
    let cancelled = false;
    const run = () => {
      if (!cancelled) fetchMessages(selectedId);
    };
    run();
    const timer = setInterval(run, MESSAGE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [selectedId, fetchMessages]);

  // Scroll to the newest message when the count changes
  useEffect(() => {
    if (messages.length !== lastCountRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    lastCountRef.current = messages.length;
  }, [messages]);

  const selectThread = (managerId) => {
    if (managerId === selectedId) return;
    setMessages([]);
    setMessagesError("");
    setSendError("");
    setMessagesLoading(true);
    setDraft("");
    setAsReport(false);
    setSelectedId(managerId);
  };

  const send = async (e) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending || !selectedId) return;
    if (body.length > BODY_MAX) {
      setSendError(`Messages can be up to ${BODY_MAX.toLocaleString()} characters.`);
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const res = await apiFetch(
        `${API_BASE}/manager/staff-chat/${encodeURIComponent(selectedId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body, kind: asReport ? "report" : "message" }),
        },
      );
      if (!res.ok) {
        setSendError(await readError(res, "Could not send your message."));
        return;
      }
      const data = await res.json().catch(() => null);
      if (data?.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.message.id)
            ? prev
            : [...prev, { mine: true, ...data.message }],
        );
      }
      setDraft("");
      setAsReport(false);
      fetchMessages(selectedId);
      fetchThreads();
    } catch (err) {
      console.error("Error sending staff chat message:", err);
      setSendError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const selectedThread = threads.find((t) => t.manager_id === selectedId) || null;
  const q = threadSearch.trim().toLowerCase();
  const visibleThreads = threads.filter(
    (t) =>
      !q ||
      String(t.username || "").toLowerCase().includes(q) ||
      String(t.full_name || "").toLowerCase().includes(q),
  );
  const totalUnread = threads.reduce((sum, t) => sum + (Number(t.unread) || 0), 0);

  const conversationTitle = supervisor
    ? selectedThread?.username || "Conversation"
    : "Supervisors";

  const conversation = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-plum-100/80 px-4 py-3">
        {supervisor && (
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="btn-icon -ml-2 lg:hidden"
            aria-label="Back to chats"
          >
            <Icon name="chevronLeft" className="h-5 w-5" />
          </button>
        )}
        <Avatar name={selectedThread?.full_name || conversationTitle} size="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 truncate font-semibold text-gray-900">
            {conversationTitle}
            {supervisor && selectedThread?.role && (
              <span className={`badge ${roleBadge(selectedThread.role)} capitalize`}>
                {selectedThread.role}
              </span>
            )}
          </p>
          <p className="truncate text-xs text-gray-500">
            {supervisor
              ? selectedThread?.full_name || "Only supervisors and this manager see this chat."
              : "Questions and reports go to every supervisor."}
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-plum-50/30 px-3 py-4 sm:px-5">
        {messagesError && (
          <ErrorBanner>
            <p>{messagesError}</p>
          </ErrorBanner>
        )}
        {messagesLoading && messages.length === 0 ? (
          <LoadingBlock label="Loading messages..." />
        ) : messages.length === 0 ? (
          <EmptyState
            icon="messages"
            title="No messages yet"
            description={
              supervisor
                ? "Write the first message to this manager."
                : "Ask the supervisors a question or send them a report."
            }
          />
        ) : (
          messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              showSender={!m.mine && (supervisor || Boolean(m.sender?.username))}
            />
          ))
        )}
      </div>

      <form onSubmit={send} className="border-t border-plum-100/80 bg-white p-3 sm:p-4">
        {sendError && (
          <div className="mb-2">
            <ErrorBanner>
              <p>{sendError}</p>
            </ErrorBanner>
          </div>
        )}
        <textarea
          rows={2}
          maxLength={BODY_MAX}
          className={`input resize-none ${asReport ? "border-amber-300 bg-amber-50/60" : ""}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={asReport ? "Write your report..." : "Write a message..."}
          disabled={sending}
          aria-label="Message"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 accent-amber-600"
              checked={asReport}
              onChange={(e) => setAsReport(e.target.checked)}
              disabled={sending}
            />
            Send as report
          </label>
          <span className="mr-auto hidden text-[11px] text-gray-400 sm:inline">
            Enter to send, Shift+Enter for a new line
          </span>
          {draft.length > BODY_MAX - 200 && (
            <span className="text-[11px] text-gray-500 tabular-nums">
              {draft.length}/{BODY_MAX}
            </span>
          )}
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className={`btn btn-sm ml-auto sm:ml-0 ${asReport ? "bg-amber-500 text-white hover:bg-amber-600" : "btn-primary"}`}
          >
            <Icon name="send" className="h-3.5 w-3.5" />
            {sending ? "Sending..." : asReport ? "Send report" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <Layout>
      <div className="page space-y-6">
        <PageHeader
          eyebrow="Team"
          title={supervisor ? "Manager chats" : "Supervisor chat"}
          subtitle={
            supervisor
              ? "Messages and reports from managers. Every supervisor sees these chats."
              : "Message the supervisors or send them a report."
          }
          actions={
            <button
              type="button"
              onClick={() => {
                fetchThreads();
                if (selectedId) fetchMessages(selectedId);
              }}
              className="btn border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
          }
        />

        {threadsError && (
          <ErrorBanner>
            <p>{threadsError}</p>
          </ErrorBanner>
        )}

        {supervisor ? (
          <div className="card grid h-[calc(100vh-15rem)] min-h-[480px] grid-cols-1 overflow-hidden lg:grid-cols-[320px_minmax(0,1fr)]">
            {/* Thread list */}
            <div
              className={`min-h-0 flex-col border-plum-100/80 lg:flex lg:border-r ${
                selectedId ? "hidden" : "flex"
              }`}
            >
              <div className="border-b border-plum-100/80 p-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="card-title">Chats</p>
                  {totalUnread > 0 && (
                    <span className="badge badge-gold">{totalUnread} unread</span>
                  )}
                </div>
                <div className="relative">
                  <Icon
                    name="search"
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    className="input pl-9"
                    placeholder="Search managers..."
                    value={threadSearch}
                    onChange={(e) => setThreadSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="min-h-0 flex-1 divide-y divide-plum-100/60 overflow-y-auto">
                {threadsLoading ? (
                  <LoadingBlock label="Loading chats..." />
                ) : visibleThreads.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-400">
                    {q ? "No managers match your search." : "No managers to chat with yet."}
                  </p>
                ) : (
                  visibleThreads.map((t) => (
                    <ThreadRow
                      key={t.manager_id}
                      thread={t}
                      active={t.manager_id === selectedId}
                      myId={me.id}
                      onSelect={selectThread}
                    />
                  ))
                )}
              </div>
            </div>

            {/* Conversation */}
            <div className={`min-h-0 ${selectedId ? "block" : "hidden lg:block"}`}>
              {selectedId ? (
                conversation
              ) : (
                <div className="flex h-full items-center justify-center p-6">
                  <EmptyState
                    icon="messages"
                    title="Pick a chat"
                    description="Choose a manager on the left to read and reply."
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card h-[calc(100vh-15rem)] min-h-[480px] overflow-hidden">
            {selectedId ? (
              conversation
            ) : threadsLoading ? (
              <LoadingBlock label="Loading chat..." />
            ) : (
              <EmptyState
                icon="messages"
                title="Chat not available"
                description="Your chat with the supervisors could not be opened. Try Refresh."
              />
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
