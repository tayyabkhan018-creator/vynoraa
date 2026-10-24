import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  Send,
  Search,
  ArrowLeft,
  CheckCheck,
  Check,
  Clock,
  ExternalLink,
  ShieldCheck,
  Inbox,
  Briefcase,
  ChevronRight,
  Circle,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Button from '../../components/common/Button';

export default function MessagesPage() {
  const { collaborationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCollabId, setSelectedCollabId] = useState(
    collaborationId ? Number(collaborationId) : null
  );

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);
  const pollTimerRef = useRef(null);

  // Sync route param with state
  useEffect(() => {
    if (collaborationId) {
      setSelectedCollabId(Number(collaborationId));
    }
  }, [collaborationId]);

  // Load conversations list on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  // Poll conversations every 10 seconds to update unread counts
  useEffect(() => {
    const timer = setInterval(() => {
      fetchConversations(false);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const fetchConversations = async (showLoading = true) => {
    if (showLoading) setLoadingConversations(true);
    try {
      const res = await fetch('/api/v1/messages/conversations', {
        credentials: 'include',
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        const list = json.data || [];
        setConversations(list);

        // Auto-select first conversation if none selected and not on mobile
        if (!selectedCollabId && list.length > 0 && window.innerWidth >= 768) {
          setSelectedCollabId(list[0].collaboration_id);
          navigate(`/messages/${list[0].collaboration_id}`, { replace: true });
        }
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      if (showLoading) setLoadingConversations(false);
    }
  };

  // When selectedCollabId changes, fetch messages and set up polling
  useEffect(() => {
    if (!selectedCollabId) {
      setMessages([]);
      return;
    }

    fetchMessages(true);

    // Poll messages every 4 seconds for real-time feel
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    pollTimerRef.current = setInterval(() => {
      fetchMessages(false);
    }, 4000);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [selectedCollabId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async (showLoading = false) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const res = await fetch(`/api/v1/messages/collaboration/${selectedCollabId}`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setMessages(json.data || []);
      } else {
        if (showLoading) setError(json.message || 'Failed to load messages');
      }
    } catch (err) {
      if (showLoading) setError('Network error while fetching messages');
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || !selectedCollabId || sending) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    setSending(true);

    try {
      const res = await fetch(`/api/v1/messages/collaboration/${selectedCollabId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message_text: messageText }),
      });

      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setMessages((prev) => [...prev, json.data]);
        // Refresh conversation preview
        fetchConversations(false);
      } else {
        alert(json.message || 'Failed to send message');
      }
    } catch (err) {
      alert('Network error while sending message');
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find(
    (c) => c.collaboration_id === selectedCollabId
  );

  const isBusiness = user?.role === 'business';

  // Get counterparty display info
  const getPartnerInfo = (conv) => {
    if (isBusiness) {
      return {
        name: conv.influencer_name || 'Creator',
        handle: conv.influencer_handle ? `@${conv.influencer_handle}` : '',
        avatar:
          conv.influencer_avatar_url ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${conv.influencer_name}`,
        roleLabel: 'Influencer',
      };
    } else {
      return {
        name: conv.company_name || 'Brand Partner',
        handle: 'Brand Sponsor',
        avatar: conv.business_logo_url || null,
        initials: conv.company_name?.slice(0, 2).toUpperCase() || 'BP',
        roleLabel: 'Business',
      };
    }
  };

  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const partner = getPartnerInfo(c);
    return (
      partner.name.toLowerCase().includes(q) ||
      partner.handle.toLowerCase().includes(q) ||
      c.campaign_title?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-brand-600" />
              Direct Messages
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              1-on-1 real-time communication between active collaboration partners.
            </p>
          </div>

          <Link
            to={isBusiness ? '/business/collaborations' : '/influencer/collaborations'}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <Briefcase className="w-3.5 h-3.5" />
            View All Contracts
          </Link>
        </div>

        {/* Messaging Container */}
        <div className="flex-1 bg-surface-panel border border-surface-border rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[580px] max-h-[720px]">
          {/* Left Sidebar: Threads List */}
          <div
            className={`w-full md:w-80 lg:w-96 border-r border-surface-border flex flex-col bg-surface-panel ${
              selectedCollabId ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Search filter */}
            <div className="p-3 border-b border-surface-border">
              <div className="relative">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search partner or campaign..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface-ground border border-surface-border rounded-lg pl-9 pr-3 py-1.5 text-xs text-ink-primary focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            {/* Conversation Threads */}
            <div className="flex-1 overflow-y-auto divide-y divide-surface-border/50">
              {loadingConversations ? (
                <div className="p-8 text-center text-xs text-ink-muted flex flex-col items-center justify-center">
                  <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                  Loading conversations...
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-ink-muted">
                  <Inbox className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-medium">No active conversation threads</p>
                  <p className="text-[11px] text-ink-secondary mt-1">
                    Direct messaging is automatically enabled once a collaboration contract is active.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const partner = getPartnerInfo(conv);
                  const isSelected = conv.collaboration_id === selectedCollabId;
                  const hasUnread = conv.unread_count > 0;

                  return (
                    <button
                      key={conv.collaboration_id}
                      onClick={() => {
                        setSelectedCollabId(conv.collaboration_id);
                        navigate(`/messages/${conv.collaboration_id}`);
                      }}
                      className={`w-full p-3.5 flex items-start gap-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-surface-ground border-l-4 border-l-brand-600'
                          : 'hover:bg-surface-ground/60'
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        {partner.avatar ? (
                          <img
                            src={partner.avatar}
                            alt={partner.name}
                            className="w-10 h-10 rounded-full object-cover border border-surface-border"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center font-bold text-xs">
                            {partner.initials}
                          </div>
                        )}
                        {hasUnread && (
                          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-brand-600 rounded-full border-2 border-surface-panel"></span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-xs font-bold text-ink-primary truncate">
                            {partner.name}
                          </span>
                          {conv.last_message_time && (
                            <span className="text-[10px] text-ink-muted whitespace-nowrap">
                              {new Date(conv.last_message_time).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-brand-600 font-medium truncate mb-1">
                          {conv.campaign_title}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-xs truncate ${
                              hasUnread
                                ? 'font-bold text-ink-primary'
                                : 'text-ink-secondary'
                            }`}
                          >
                            {conv.last_message_text || 'Start conversation...'}
                          </p>

                          {hasUnread && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-600 text-white flex-shrink-0">
                              {conv.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Main Chat Area */}
          <div
            className={`flex-1 flex flex-col bg-surface-panel ${
              !selectedCollabId ? 'hidden md:flex' : 'flex'
            }`}
          >
            {activeConversation ? (
              <>
                {/* Active Chat Header */}
                <div className="p-3.5 border-b border-surface-border flex items-center justify-between gap-3 bg-surface-panel">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Mobile back button to threads list */}
                    <button
                      onClick={() => {
                        setSelectedCollabId(null);
                        navigate('/messages');
                      }}
                      className="md:hidden p-1.5 -ml-1 text-ink-secondary hover:text-ink-primary"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    {/* Counterparty avatar & names */}
                    {(() => {
                      const partner = getPartnerInfo(activeConversation);
                      return (
                        <div className="flex items-center gap-2.5 min-w-0">
                          {partner.avatar ? (
                            <img
                              src={partner.avatar}
                              alt={partner.name}
                              className="w-9 h-9 rounded-full object-cover border border-surface-border flex-shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                              {partner.initials}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-ink-primary truncate">
                                {partner.name}
                              </span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-surface-ground text-ink-muted border border-surface-border">
                                {partner.roleLabel}
                              </span>
                            </div>
                            <span className="text-[11px] text-ink-muted truncate block">
                              Campaign: {activeConversation.campaign_title}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Actions: View Contract */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link
                      to={`/collaborations/${activeConversation.collaboration_id}`}
                      className="px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface-ground hover:bg-surface-border text-xs font-semibold text-ink-primary flex items-center gap-1.5 transition-colors"
                    >
                      <span>Contract #{activeConversation.collaboration_id}</span>
                      <ExternalLink className="w-3 h-3 text-ink-muted" />
                    </Link>
                  </div>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface-ground/30">
                  {loadingMessages ? (
                    <div className="flex flex-col items-center justify-center h-full text-xs text-ink-muted">
                      <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                      Loading messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center p-6 text-ink-muted">
                      <MessageSquare className="w-10 h-10 mb-2 opacity-30 text-brand-600" />
                      <p className="text-xs font-bold text-ink-primary">
                        No messages in this collaboration yet
                      </p>
                      <p className="text-[11px] text-ink-secondary mt-1 max-w-xs">
                        Say hello, discuss deliverables, clarify campaign expectations, or arrange sample delivery.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === user?.id;

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[78%] sm:max-w-md rounded-2xl px-4 py-2.5 shadow-sm text-xs ${
                              isMe
                                ? 'bg-brand-600 text-white rounded-br-none'
                                : 'bg-surface-panel text-ink-primary border border-surface-border rounded-bl-none'
                            }`}
                          >
                            {!isMe && (
                              <span className="block text-[10px] font-bold text-brand-600 mb-1">
                                {msg.sender_name}
                              </span>
                            )}
                            <p className="whitespace-pre-line leading-relaxed break-words">
                              {msg.message_text}
                            </p>
                          </div>

                          {/* Timestamp and delivery receipts */}
                          <div
                            className={`flex items-center gap-1 mt-1 text-[10px] text-ink-muted px-1 ${
                              isMe ? 'flex-row-reverse' : ''
                            }`}
                          >
                            <span>
                              {new Date(msg.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMe && (
                              <span>
                                {msg.is_read ? (
                                  <CheckCheck className="w-3 h-3 text-emerald-500" title="Read" />
                                ) : (
                                  <Check className="w-3 h-3 text-ink-muted" title="Delivered" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input Box */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-surface-border bg-surface-panel flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Type a message... (Press Enter to send)"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    disabled={sending}
                    className="flex-1 bg-surface-ground border border-surface-border rounded-xl px-4 py-2.5 text-xs text-ink-primary focus:outline-none focus:border-brand-500 transition-colors"
                  />

                  <button
                    type="submit"
                    disabled={!newMessage.trim() || sending}
                    className="p-2.5 bg-brand-600 text-white rounded-xl hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              /* No Conversation Selected Placeholder */
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-ink-muted">
                <div className="w-14 h-14 rounded-2xl bg-surface-ground border border-surface-border flex items-center justify-center mb-3">
                  <MessageSquare className="w-7 h-7 text-brand-600" />
                </div>
                <h3 className="text-sm font-bold text-ink-primary">Select a Conversation</h3>
                <p className="text-xs text-ink-secondary mt-1 max-w-xs">
                  Choose a collaboration contract from the list to view the direct message thread.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
