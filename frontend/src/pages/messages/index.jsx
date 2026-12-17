import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import Avatar from "@/Components/Avatar";
import { clientServer } from "@/config";
import DashboardLayout from "@/layout/DashboardLayout";
import UserLayout from "@/layout/UserLayout";
import styles from "./styles.module.css";

function request(url, options = {}) {
  return clientServer.request({
    url, timeout: 15000, ...options,
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  }).then(response => response.data);
}

function usePolling(refresh, interval, revision = 0) {
  const run = useEffectEvent(refresh);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function tick() {
      if (busy || document.hidden || !localStorage.getItem("token")) return;
      busy = true;
      try { await run(controller.signal); }
      finally { busy = false; }
    }
    tick();
    const timer = setInterval(tick, interval);
    document.addEventListener("visibilitychange", tick);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [interval, revision]);
}

function failure(error) {
  if (error.response?.status === 401) return "Your session expired. Please sign in again.";
  if (error.response?.status === 403) return "You can only message accepted connections.";
  return "Could not refresh messages. Retrying automatically.";
}

function Inbox({ selected, query, page, setPage, revision }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  usePolling(async (signal) => {
    try {
      const result = await request("/messages", { signal, params: { q: query, page } });
      if (signal.aborted) return;
      setData(result);
      setError("");
    } catch (err) {
      if (signal.aborted) return;
      if (err.response?.status === 401) setData(null);
      setError(failure(err));
    }
  }, 15000, revision);

  return (
    <div className={styles.contacts}>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading conversations...</p>}
      {data?.conversations.map(({ peer, latest }) => (
        <Link key={peer._id} href={`/messages?with=${peer._id}`} scroll={false}
          aria-current={selected === peer._id ? "page" : undefined}>
          <Avatar user={peer} />
          <div>
            <strong>{peer.name}</strong>
            <span>{latest ? (latest.sender === peer._id ? "" : "You: ") + latest.body : "@" + peer.username}</span>
          </div>
        </Link>
      ))}
      {data?.conversations.length === 0 && (
        <p>{query || page ? "No matches found." : <>No connections yet. <Link href="/discover">Discover people</Link> to start a conversation.</>}</p>
      )}
      <div className={styles.pagination}>
        {page > 0 && <button onClick={() => setPage(page - 1)}>Previous</button>}
        {data?.more && <button onClick={() => setPage(page + 1)}>Next</button>}
      </div>
    </div>
  );
}

function mergeMessages(current, incoming) {
  const byId = new Map(current.map(item => [item._id, item]));
  for (const item of incoming) byId.set(item._id, item);
  return Array.from(byId.values()).sort((a, b) => a._id.localeCompare(b._id));
}

function Conversation({ id, onSent }) {
  const url = "/messages/" + id;
  const [peer, setPeer] = useState(null);
  const [items, setItems] = useState([]);
  const [more, setMore] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const cursor = useRef(null);
  const retryId = useRef(null);
  const log = useRef(null);
  const follow = useRef(true);
  const previousHeight = useRef(null);

  function handleFailure(err, detail) {
    if ([401, 403].includes(err.response?.status)) {
      cursor.current = null;
      setPeer(null);
      setItems([]);
      setError(failure(err));
    } else if (detail) setActionError(detail);
    else setError(failure(err));
  }

  usePolling(async signal => {
    try {
      const after = cursor.current;
      const data = await request(url, { signal, params: { after } });
      if (signal.aborted) return;
      setError("");
      setPeer(data.peer);
      if (!after) setMore(data.more);
      if (data.messages.length) {
        cursor.current = data.messages.at(-1)._id;
        setItems(current => mergeMessages(current, data.messages));
      }
    } catch (err) {
      if (!signal.aborted) handleFailure(err);
    }
  }, 4000);

  useLayoutEffect(() => {
    const list = log.current;
    if (!list) return;
    if (previousHeight.current !== null) {
      list.scrollTop += list.scrollHeight - previousHeight.current;
      previousHeight.current = null;
    } else if (follow.current) list.scrollTop = list.scrollHeight;
  }, [items]);

  async function loadOlder() {
    if (!items.length || loadingHistory) return;
    setLoadingHistory(true);
    setActionError("");
    try {
      const data = await request(url, { params: { before: items[0]._id } });
      if (!log.current) return;
      previousHeight.current = log.current.scrollHeight;
      setItems(current => mergeMessages(current, data.messages));
      setMore(data.more);
    } catch (err) {
      handleFailure(err, "Could not load earlier messages. Try again.");
    } finally { setLoadingHistory(false); }
  }

  async function send(event) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setActionError("");
    try {
      retryId.current ??= crypto.randomUUID();
      const { message } = await request(url, {
        method: "POST", data: { body: draft.trim(), clientId: retryId.current },
      });
      follow.current = true;
      setItems(current => mergeMessages(current, [message]));
      setDraft("");
      retryId.current = null;
      onSent();
    } catch (err) {
      handleFailure(err, "Message could not be sent. Try again.");
    } finally { setSending(false); }
  }

  return (
    <section className={styles.thread} aria-label="Conversation">
      <header>
        <Link className={styles.back} href="/messages" aria-label="Back to messages">&larr;</Link>
        {peer && <>
          <Avatar user={peer} />
          <Link href={`/view_profile/${encodeURIComponent(peer.username)}`}>
            <strong>{peer.name}</strong><span>@{peer.username}</span>
          </Link>
        </>}
      </header>
      {error && <p role="alert">{error}</p>}
      {!peer && !error && <p role="status">Loading messages...</p>}
      {peer && <>
        <div className={styles.history} role="log" aria-label="Message history" ref={log}
          onScroll={({ currentTarget: el }) => {
            follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 60;
          }}>
          {more && <button disabled={loadingHistory} onClick={loadOlder}>
            {loadingHistory ? "Loading..." : "Load earlier messages"}
          </button>}
          {!items.length && <p>Start your conversation with {peer.name}.</p>}
          {items.map(message => (
            <div key={message._id} className={message.sender === id ? styles.received : styles.sent}>
              <p>{message.body}</p>
              <time dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </time>
            </div>
          ))}
        </div>
        {actionError && <p role="alert">{actionError}</p>}
        <form className={styles.compose} onSubmit={send}>
          <textarea aria-label="Message" placeholder="Write a message..." rows={2}
            maxLength={2000} value={draft} readOnly={sending}
            onChange={event => { setDraft(event.target.value); retryId.current = null; }}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form.requestSubmit();
              }
            }} />
          <button disabled={sending || !draft.trim()}>{sending ? "Sending..." : "Send"}</button>
        </form>
      </>}
    </section>
  );
}

export default function Messages() {
  const router = useRouter();
  const id = router.query.with;
  const selected = typeof id === "string" && /^[a-f0-9]{24}$/.test(id) ? id : null;
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    // Never mix private history between accounts after a sign-in or logout in another tab.
    function resetSession(event) {
      if (event.key === "token" || event.key === null) window.location.reload();
    }
    window.addEventListener("storage", resetSession);
    return () => window.removeEventListener("storage", resetSession);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <UserLayout>
      <Head><title>Messages | ProConnect</title></Head>
      <DashboardLayout>
        <div className={styles.panel} data-open={Boolean(selected)}>
          <section className={styles.inbox}>
            <h1>Messages</h1>
            <input type="search" aria-label="Search connections" placeholder="Search connections"
              value={search} maxLength={80} onChange={event => setSearch(event.target.value)} />
            <Inbox key={query + ":" + page} {...{ selected, query, page, setPage, revision }} />
          </section>
          {selected ? <Conversation key={selected} id={selected} onSent={() => setRevision(n => n + 1)} /> : (
            <section className={styles.empty}>
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path d="M8 22Q8 10 20 10H42Q54 10 54 22V36Q54 48 42 48H24L10 57V42Q8 40 8 36Z" fill="#eef1ff" stroke="currentColor" strokeWidth="3" />
                <path d="M19 25h24M19 34h15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <path fill="#ffa515" d="M53 0Q54 10 64 11Q54 12 53 22Q52 12 42 11Q52 10 53 0"/>
              </svg>
              <h2>Your <em>messages</em></h2>
              <p>Choose a connection to start a private conversation.</p>
            </section>
          )}
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}
