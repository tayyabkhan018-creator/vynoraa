import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MessageSquare, Send, Search, ArrowLeft, CheckCheck, Check, ExternalLink, Inbox, Briefcase } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import { api, resolveUploadUrl } from '../../services/api';

const LIST_REFRESH_MS = 10000;
const THREAD_REFRESH_MS = 4000;
const ROLE_LABELS = { business: 'Business', influencer: 'Creator' };

const pathFor = (conv) =>
  conv.kind === 'support' ? `/messages/support/${conv.user_id}` : `/messages/${conv.collaboration_id}`;

// Who the conversation is with, as seen by the signed in person
function describe(conv, viewerRole) {
  if (conv.kind === 'support') {
    return viewerRole === 'admin'
      ? { name: conv.name || conv.email, label: ROLE_LABELS[conv.role], detail: conv.email, avatar: conv.avatar_url }
      : { name: 'VYNORA Admin', label: 'Support', detail: 'Messages from the VYNORA team' };
  }
  const contract = { label: 'Contract', detail: conv.campaign_title };
  if (viewerRole === 'admin') return { ...contract, name: `${conv.company_name} and ${conv.influencer_name}` };
  return viewerRole === 'business'
    ? { ...contract, name: conv.influencer_name, label: 'Creator', avatar: conv.influencer_avatar_url }
    : { ...contract, name: conv.company_name, label: 'Business', avatar: conv.business_logo_url };
}

function formatTime(value) {
  const date = new Date(value);
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? time : `${date.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`;
}

function Avatar({ name, url }) {
  const shape = 'w-10 h-10 rounded-full border flex-shrink-0';
  return url ? (
    <img src={resolveUploadUrl(url)} alt="" className={`${shape} border-surface-border object-cover`} />
  ) : (
    <span
      aria-hidden="true"
      className={`${shape} border-brand-200 bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-sm`}
    >
      {name?.slice(0, 2).toUpperCase()}
    </span>
  );
}

function ListRow({ partner, selected, onClick, preview, time, unread = 0 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected || undefined}
      className={`w-full p-3.5 flex items-start gap-3 text-left border-l-4 transition-colors ${
        selected ? 'bg-surface-subtle border-l-brand-600' : 'border-l-transparent hover:bg-surface-ground'
      }`}
    >
      <Avatar name={partner.name} url={partner.avatar} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-ink-primary truncate">{partner.name}</span>
          {time && <span className="text-xs text-ink-muted whitespace-nowrap">{formatTime(time)}</span>}
        </span>
        <span className="block text-xs text-brand-700 truncate">{partner.detail}</span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span className={`text-sm truncate ${unread > 0 ? 'font-bold text-ink-primary' : 'text-ink-secondary'}`}>
            {preview}
          </span>
          {unread > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand-600 text-white flex-shrink-0">
              {unread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

function Notice({ icon: Icon, title, children }) {
  return (
    <div className="h-full flex flex-col items-center justify-center p-8 text-center text-sm text-ink-secondary">
      <Icon className="w-8 h-8 mb-3 text-brand-600" aria-hidden="true" />
      <p className="font-bold text-ink-primary">{title}</p>
      {children && <p className="mt-1 max-w-xs">{children}</p>}
    </div>
  );
}

// One open conversation. The page gives it a new key for each thread, so nothing carries over between them.
function Thread({ endpoint, isSupport, listed, viewer, onActivity }) {
  const [messages, setMessages] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [sendError, setSendError] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await api.get(endpoint);
        if (ignore) return;
        setMessages(isSupport ? res.data.messages : res.data);
        if (isSupport) setParticipant({ ...res.data.participant, kind: 'support' });
        setLoadError('');
      } catch (err) {
        if (!ignore) setLoadError(err.message);
      }
    };
    load();
    const timer = setInterval(load, THREAD_REFRESH_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [endpoint, isSupport]);

  // Follow new messages only, so refreshing doesn't pull someone away from older ones
  const lastMessageId = messages?.at(-1)?.id;
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [lastMessageId]);

  const handleSend = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setSendError('');
    try {
      const res = await api.post(endpoint, { message_text: text });
      // A refresh may already have picked the new message up
      setMessages((current) => [...(current || []).filter((message) => message.id !== res.data.id), res.data]);
      setDraft('');
      onActivity();
    } catch (err) {
      setSendError(`Not sent. ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const conversation = listed || participant;
  const partner = conversation && describe(conversation, viewer.role);

  return (
    <>
      <div className="p-3.5 border-b border-surface-border flex items-center gap-3 min-h-[69px]">
        <Link
          to="/messages"
          aria-label="Back to conversations"
          className="md:hidden w-11 h-11 -ml-2 flex items-center justify-center text-ink-secondary"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        {partner && (
          <>
            <Avatar name={partner.name} url={partner.avatar} />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-ink-primary truncate">{partner.name}</h2>
              <p className="text-xs text-ink-muted truncate">
                {partner.label}: {partner.detail}
              </p>
            </div>
          </>
        )}
        {listed?.kind === 'collaboration' && (
          <Link
            to={`/collaborations/${listed.collaboration_id}`}
            className="flex-shrink-0 px-3 py-2 rounded-lg border border-surface-border hover:bg-surface-subtle text-xs font-semibold text-ink-primary flex items-center gap-1.5"
          >
            View contract
            <ExternalLink className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div ref={feedRef} className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3 bg-surface-ground">
        {messages === null ? (
          <Notice icon={MessageSquare} title={loadError ? "This conversation couldn't load" : 'Loading messages...'}>
            {loadError}
          </Notice>
        ) : messages.length === 0 ? (
          <Notice icon={MessageSquare} title="No messages yet">
            Write the first one below.
          </Notice>
        ) : (
          messages.map((message) => {
            const isMine = message.sender_id === viewer.id;
            return (
              <div key={message.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] sm:max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                    isMine
                      ? 'bg-brand-600 text-white rounded-br-none'
                      : 'bg-surface-panel text-ink-primary border border-surface-border rounded-bl-none'
                  }`}
                >
                  {!isMine && <span className="block text-xs font-bold text-brand-700 mb-0.5">{message.sender_name}</span>}
                  <p className="whitespace-pre-line leading-relaxed break-words">{message.message_text}</p>
                </div>
                <span className="flex items-center gap-1 mt-1 px-1 text-xs text-ink-muted">
                  {formatTime(message.created_at)}
                  {isMine &&
                    (message.is_read ? (
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-600" role="img" aria-label="Read" />
                    ) : (
                      <Check className="w-3.5 h-3.5" role="img" aria-label="Sent" />
                    ))}
                </span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-surface-border">
        {sendError && (
          <p role="alert" className="mb-2 px-1 text-sm text-rose-700">
            {sendError}
          </p>
        )}
        {!isSupport && viewer.role !== 'admin' && !sendError && (
          <p className="mb-2 px-1 text-xs text-ink-muted">
            Keep contact on VYNORA. Messages with phone numbers or emails are blocked and reported to the admins.
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Message"
            placeholder="Type a message"
            maxLength={4000}
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="flex-1 min-w-0 min-h-11 bg-white border border-surface-border rounded-xl px-4 text-sm text-ink-primary focus:border-brand-600"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim() || sending || messages === null}
            className="w-11 h-11 flex items-center justify-center bg-brand-600 text-white rounded-xl hover:bg-brand-700 disabled:opacity-50 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </>
  );
}

export default function MessagesPage() {
  const { collaborationId, supportUserId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  // Contract conversations need an active subscription, conversations with the admins don't
  const adminChatsOnly = user.role === 'business' && !user.subscription_active;

  const [conversations, setConversations] = useState(null);
  const [listError, setListError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [people, setPeople] = useState({ query: '', users: [] });

  const query = searchQuery.trim().toLowerCase();
  const hasSelection = Boolean(collaborationId || supportUserId);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await api.get('/messages/conversations');
        if (ignore) return;
        setConversations(adminChatsOnly ? res.data.filter((conv) => conv.kind === 'support') : res.data);
        setListError('');
      } catch (err) {
        if (!ignore) setListError(err.message);
      }
    };
    load();
    const timer = setInterval(load, LIST_REFRESH_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [refreshCount, adminChatsOnly]);

  // Where both panes are visible, open the latest conversation instead of leaving one empty
  useEffect(() => {
    if (!hasSelection && conversations?.length > 0 && window.matchMedia('(min-width: 768px)').matches) {
      navigate(pathFor(conversations[0]), { replace: true });
    }
  }, [hasSelection, conversations, navigate]);

  // Admins can also start a conversation with any brand or creator
  useEffect(() => {
    if (!isAdmin || query.length < 2) return;
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/admin/users?search=${encodeURIComponent(query)}`);
        if (!ignore) setPeople({ query, users: res.data.users });
      } catch (err) {
        if (!ignore) setListError(err.message);
      }
    }, 250);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [isAdmin, query]);

  const isSelected = (conv) =>
    conv.kind === 'support'
      ? String(conv.user_id) === supportUserId
      : String(conv.collaboration_id) === collaborationId;

  const matches = (conversations || []).filter((conv) => {
    const { name, detail } = describe(conv, user.role);
    return `${name} ${detail}`.toLowerCase().includes(query);
  });
  // People who already have an admin conversation are listed above
  const newPeople = (isAdmin && query.length >= 2 && people.query === query ? people.users : []).filter(
    (person) => !matches.some((conv) => conv.kind === 'support' && conv.user_id === person.id)
  );
  const searchingPeople = isAdmin && query.length >= 2 && people.query !== query && !listError;

  const emptyNotice = () => {
    if (listError) return null;
    if (conversations === null || searchingPeople) return <Notice icon={Inbox} title="Loading..." />;
    if (query) {
      return (
        <Notice icon={Search} title={`Nothing found for "${searchQuery.trim()}"`}>
          {isAdmin ? 'Try a name, username or email address.' : 'Try a name or campaign title.'}
        </Notice>
      );
    }
    return (
      <Notice icon={Inbox} title="No conversations yet">
        {isAdmin
          ? 'Search for a brand or creator above to message them.'
          : 'A conversation opens here when a contract starts or the VYNORA team writes to you.'}
      </Notice>
    );
  };

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Messages</h1>
            <p className="text-sm text-ink-secondary mt-0.5">
              {isAdmin
                ? 'Message any brand or creator, and look in on contract conversations.'
                : 'Talk to the people you have contracts with.'}
            </p>
          </div>
          {!isAdmin && (
            <Link
              to={`/${user.role}/collaborations`}
              className="py-2 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              View contracts
            </Link>
          )}
        </div>

        <div className="h-[calc(100dvh-190px)] min-h-[480px] max-h-[760px] bg-surface-panel border border-surface-border rounded-2xl shadow-sm overflow-hidden flex">
          <div
            className={`w-full md:w-80 lg:w-96 md:border-r border-surface-border flex-col ${
              hasSelection ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-3 border-b border-surface-border relative">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-6 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={isAdmin ? 'Search people and conversations' : 'Search conversations'}
                placeholder={isAdmin ? 'Search by name or email' : 'Search by name or campaign'}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full min-h-11 bg-white border border-surface-border rounded-lg pl-9 pr-3 text-sm text-ink-primary focus:border-brand-600"
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
              {listError && (
                <p role="alert" className="m-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
                  {listError}
                </p>
              )}
              {matches.map((conv) => (
                <ListRow
                  key={pathFor(conv)}
                  partner={describe(conv, user.role)}
                  selected={isSelected(conv)}
                  onClick={() => navigate(pathFor(conv))}
                  preview={conv.last_message_text || 'No messages yet'}
                  time={conv.last_message_time}
                  unread={conv.unread_count}
                />
              ))}
              {newPeople.length > 0 && (
                <>
                  <h2 className="px-4 pt-4 pb-1 text-sm font-bold text-ink-primary">Start a conversation</h2>
                  {newPeople.map((person) => (
                    <ListRow
                      key={person.id}
                      partner={{ name: person.display_name || person.email, detail: person.email, avatar: person.avatar_url }}
                      selected={String(person.id) === supportUserId}
                      onClick={() => navigate(`/messages/support/${person.id}`)}
                      preview={ROLE_LABELS[person.role]}
                    />
                  ))}
                </>
              )}
              {matches.length === 0 && newPeople.length === 0 && emptyNotice()}
            </div>
          </div>

          <div className={`flex-1 min-w-0 flex-col ${hasSelection ? 'flex' : 'hidden md:flex'}`}>
            {hasSelection ? (
              <Thread
                key={supportUserId ? `support-${supportUserId}` : collaborationId}
                endpoint={supportUserId ? `/messages/support/${supportUserId}` : `/messages/collaboration/${collaborationId}`}
                isSupport={Boolean(supportUserId)}
                listed={conversations?.find(isSelected)}
                viewer={user}
                onActivity={() => setRefreshCount((count) => count + 1)}
              />
            ) : (
              <Notice icon={MessageSquare} title="Choose a conversation">
                {isAdmin ? 'Pick one from the list, or search for someone to message.' : 'Pick one from the list to read it.'}
              </Notice>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
