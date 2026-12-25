import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, X } from 'lucide-react';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { api, resolveUploadUrl } from '../../services/api';

const money = (value) => `₨ ${Number(value || 0).toLocaleString()}`;
const day = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not yet';
const externalUrl = (url) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

const PLATFORMS = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', multiple: 'Several platforms' };

const CONTRACT_STATUS = {
  in_progress: ['In progress', 'brand'],
  submitted: ['In review', 'warning'],
  revision_requested: ['Revision requested', 'danger'],
  completed: ['Completed', 'success'],
  cancelled: ['Cancelled', 'neutral'],
};
const CAMPAIGN_STATUS = {
  published: ['Open', 'brand'],
  in_progress: ['Live', 'warning'],
  completed: ['Completed', 'success'],
  draft: ['Draft', 'neutral'],
  cancelled: ['Taken down', 'danger'],
};
const PROOF_STATUS = {
  ...CONTRACT_STATUS,
  completed: ['Approved', 'success'],
  replaced: ['Replaced by a newer proof', 'neutral'],
};
const SUBSCRIPTION_STATUS = {
  active: ['Active', 'success'],
  expired: ['Expired', 'danger'],
  unpaid: ['Unpaid', 'warning'],
};
const totalOf = (payments) => money(payments.reduce((sum, payment) => sum + Number(payment.amount), 0));
const statusFilters = (labels) =>
  Object.entries(labels).map(([value, [label]]) => ({ label, test: (item) => item.status === value }));

function StatusBadge({ labels, status }) {
  const [label, variant] = labels[status] || [status, 'neutral'];
  return <Badge variant={variant}>{label}</Badge>;
}

function Facts({ rows }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="font-medium text-ink-primary break-words">{value || 'Not given'}</dd>
        </div>
      ))}
    </dl>
  );
}

function TextBlock({ label, children }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="text-ink-primary whitespace-pre-line break-words">{children}</p>
    </div>
  );
}

const linkClass = 'inline-flex items-center gap-1.5 font-semibold text-brand-600 underline underline-offset-4';

function ContractList({ contracts, person }) {
  if (contracts.length === 0) return <p className="text-ink-muted">No contracts yet.</p>;
  return (
    <div>
      <p className="text-xs text-ink-muted mb-1">Contracts</p>
      <ul className="divide-y divide-surface-border border-y border-surface-border">
        {contracts.map((contract) => (
          <li key={contract.id} className="py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
            <div className="min-w-0">
              <Link to={`/collaborations/${contract.id}`} className={linkClass}>
                {contract.campaign_title}
              </Link>
              <p className="text-xs text-ink-muted">With {person(contract)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-ink-primary">{money(contract.agreed_rate)}</span>
              <StatusBadge labels={CONTRACT_STATUS} status={contract.status} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Screenshot({ url, alt }) {
  if (!url) return null;
  return (
    <img
      src={resolveUploadUrl(url)}
      alt={alt}
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
      className="max-h-72 max-w-full rounded-lg border border-surface-border"
    />
  );
}

const WARNING_REASONS = {
  phone: 'a phone number',
  email: 'an email address',
  'phone,email': 'a phone number and an email address',
};
const senderOf = (item) => (item.sender_role === 'business' ? item.company_name : item.influencer_name);

function ReviewButton({ id, onReviewed }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleClick = async () => {
    setSaving(true);
    setError('');
    try {
      await api.patch(`/admin/chat-warnings/${id}/review`);
      onReviewed();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <>
      <Button loading={saving} onClick={handleClick}>
        Mark as reviewed
      </Button>
      {error && (
        <p role="alert" className="text-rose-800">
          {error}
        </p>
      )}
    </>
  );
}

const paymentFacts = (item) => [
  ['Amount', money(item.amount)],
  ['Date', day(item.created_at)],
  ['Paid with', item.payment_method],
  ['Account number', item.account_number],
  ['Reference', item.reference_id],
];

// Escrow deposits and creator payouts both belong to a contract
const contractPayment = {
  heading: (item) => item.campaign_title || 'Contract no longer exists',
  amount: (item) => money(item.amount),
  body: (item) => (
    <>
      <Facts
        rows={[
          ['Brand', item.company_name],
          ['Creator', item.influencer_name],
          ...paymentFacts(item),
          ...(item.collaboration_id ? [['Contract value', money(item.agreed_rate)]] : []),
        ]}
      />
      <Screenshot url={item.proof_screenshot_url} alt={`Payment proof for ${item.reference_id}`} />
      {item.collaboration_id && (
        <Link to={`/collaborations/${item.collaboration_id}`} className={linkClass}>
          Open contract
        </Link>
      )}
    </>
  ),
};

const SECTIONS = {
  accounts: {
    title: 'Platform accounts',
    empty: 'No brands or creators have registered yet.',
    filters: [
      { label: 'Brands', test: (item) => item.role === 'business' },
      { label: 'Creators', test: (item) => item.role === 'influencer' },
      { label: 'Suspended', test: (item) => item.status === 'suspended' },
    ],
    heading: (item) => item.display_name,
    subheading: (item) => item.email,
    badge: (item) =>
      item.status === 'suspended' ? (
        <Badge variant="danger">Suspended</Badge>
      ) : (
        <Badge variant={item.role === 'business' ? 'success' : 'brand'}>
          {item.role === 'business' ? 'Brand' : 'Creator'}
        </Badge>
      ),
    body: (item, allContracts) => {
      const isBrand = item.role === 'business';
      const contracts = allContracts.filter(
        (contract) => (isBrand ? contract.business_user_id : contract.influencer_user_id) === item.id
      );
      const completed = contracts.filter((contract) => contract.status === 'completed');
      const total = (list) => money(list.reduce((sum, contract) => sum + Number(contract.agreed_rate), 0));
      return (
        <>
          <Facts
            rows={[
              ['Joined', day(item.created_at)],
              ['City', item.city],
              [isBrand ? 'Industry' : 'Niche', item.category_or_niche],
              isBrand ? ['Campaigns posted', item.campaign_count] : ['Pitches sent', item.pitch_count],
              ['Value of all contracts', total(contracts)],
              [isBrand ? 'Value of completed contracts' : 'Earned from completed contracts', total(completed)],
            ]}
          />
          <ContractList
            contracts={contracts}
            person={(contract) => (isBrand ? contract.influencer_name : contract.company_name)}
          />
          <Link to={`/messages/support/${item.id}`} className={linkClass}>
            Message {item.display_name}
          </Link>
        </>
      );
    },
  },
  contracts: {
    title: 'Contracts',
    empty: 'No contracts yet. One starts when a brand accepts a creator.',
    filters: statusFilters(CONTRACT_STATUS),
    summary: (items) => `Worth ${money(items.reduce((sum, item) => sum + Number(item.agreed_rate), 0))} in total`,
    heading: (item) => item.campaign_title,
    subheading: (item) => `${item.company_name} with ${item.influencer_name}`,
    amount: (item) => money(item.agreed_rate),
    badge: (item) => <StatusBadge labels={CONTRACT_STATUS} status={item.status} />,
    body: (item) => (
      <>
        <Facts
          rows={[
            ['Brand', item.company_name],
            ['Creator', `${item.influencer_name} (@${item.influencer_handle})`],
            ['Platform', PLATFORMS[item.target_platform]],
            ['Proofs submitted', item.proof_count],
            ['Started', day(item.created_at)],
            ['Due', day(item.due_date)],
            ['Completed', day(item.completed_at)],
          ]}
        />
        <TextBlock label="Work to deliver">{item.deliverable_summary}</TextBlock>
        <Link to={`/collaborations/${item.id}`} className={linkClass}>
          Open contract
        </Link>
      </>
    ),
  },
  campaigns: {
    title: 'Campaigns',
    empty: 'No campaigns have been posted yet.',
    filters: statusFilters(CAMPAIGN_STATUS),
    heading: (item) => item.title,
    subheading: (item) => `${item.company_name}, ${money(item.budget_per_influencer)} per creator`,
    badge: (item) => <StatusBadge labels={CAMPAIGN_STATUS} status={item.status} />,
    body: (item, allContracts) => (
      <>
        <Facts
          rows={[
            ['Category', item.category],
            ['Platform', PLATFORMS[item.target_platform]],
            ['Creators hired', `${item.accepted_influencers} of ${item.required_influencers}`],
            ['Pitches received', item.pitch_count],
            ['Posted', day(item.created_at)],
            ['Deadline', day(item.deadline)],
          ]}
        />
        <TextBlock label="Work to deliver">{item.deliverable_summary}</TextBlock>
        <TextBlock label="Description">{item.description}</TextBlock>
        <ContractList
          contracts={allContracts.filter((contract) => contract.campaign_id === item.id)}
          person={(contract) => contract.influencer_name}
        />
        <Link to={`/campaigns/${item.id}`} className={linkClass}>
          Open campaign page
        </Link>
      </>
    ),
  },
  proofs: {
    title: 'Proof deliverables',
    empty: 'No creator has submitted proof of work yet.',
    filters: statusFilters(PROOF_STATUS),
    heading: (item) => item.campaign_title,
    subheading: (item) => `${item.influencer_name} for ${item.company_name}`,
    badge: (item) => <StatusBadge labels={PROOF_STATUS} status={item.status} />,
    body: (item) => (
      <>
        <Facts
          rows={[
            ['Submitted', day(item.submitted_at)],
            ['Reviewed', day(item.reviewed_at)],
            ['Creator', `${item.influencer_name} (@${item.influencer_handle})`],
            ['Contract value', money(item.agreed_rate)],
          ]}
        />
        <TextBlock label="Creator's notes">{item.notes || 'None'}</TextBlock>
        <TextBlock label="Brand's feedback">{item.business_feedback || 'None yet'}</TextBlock>
        <Screenshot url={item.proof_image_url} alt={`Screenshot submitted by ${item.influencer_name}`} />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={externalUrl(item.submission_url)} target="_blank" rel="noopener noreferrer" className={linkClass}>
            View live post <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <Link to={`/collaborations/${item.collaboration_id}`} className={linkClass}>
            Open contract
          </Link>
        </div>
      </>
    ),
  },
  revenue: {
    title: 'Subscription revenue',
    empty: 'No brand has paid a subscription yet.',
    filters: [],
    summary: (items) => `${totalOf(items)} received from brands`,
    heading: (item) => item.company_name || item.user_email,
    subheading: (item) => `${item.payment_method}, ${day(item.created_at)}`,
    amount: (item) => money(item.amount),
    body: (item) => (
      <>
        <Facts rows={[['Email', item.user_email], ...paymentFacts(item)]} />
        <Screenshot url={item.proof_screenshot_url} alt={`Payment proof for ${item.reference_id}`} />
        <Link to={`/messages/support/${item.user_id}`} className={linkClass}>
          Message {item.company_name || item.user_email}
        </Link>
      </>
    ),
  },
  subscriptions: {
    title: 'Business subscriptions',
    empty: 'No brands have registered yet.',
    filters: Object.entries(SUBSCRIPTION_STATUS).map(([value, [label]]) => ({
      label,
      test: (item) => item.effective_status === value,
    })),
    key: (item) => item.business_id,
    heading: (item) => item.company_name,
    subheading: (item) => item.email,
    badge: (item) => <StatusBadge labels={SUBSCRIPTION_STATUS} status={item.effective_status} />,
    body: (item, allPayments) => {
      const payments = allPayments.filter((payment) => payment.user_id === item.user_id);
      return (
        <>
          <Facts
            rows={[
              ['Contact person', item.contact_person],
              ['City', item.city],
              ['Industry', item.category],
              ['Registered', day(item.registered_at)],
              ...(item.subscription_id
                ? [
                    ['Plan', `${item.plan_name}, ${money(item.price_monthly)} a month`],
                    ['Started', day(item.starts_at)],
                    [item.effective_status === 'expired' ? 'Expired' : 'Expires', day(item.expires_at)],
                  ]
                : [['Plan', 'None yet']]),
              ['Total paid', totalOf(payments)],
            ]}
          />
          {payments.length === 0 ? (
            <p className="text-ink-muted">No subscription payments on record.</p>
          ) : (
            <div>
              <p className="text-xs text-ink-muted mb-1">Payments</p>
              <ul className="divide-y divide-surface-border border-y border-surface-border">
                {payments.map((payment) => (
                  <li key={payment.id} className="py-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="font-medium text-ink-primary">{day(payment.created_at)}</p>
                      <p className="text-xs text-ink-muted break-words">
                        {payment.payment_method}, {payment.reference_id}
                      </p>
                    </div>
                    <span className="font-semibold text-ink-primary">{money(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link to={`/messages/support/${item.user_id}`} className={linkClass}>
            Message {item.company_name}
          </Link>
        </>
      );
    },
  },
  escrow: {
    ...contractPayment,
    title: 'Escrow deposits',
    empty: 'No escrow deposits yet. A brand pays one after accepting a creator.',
    filters: Object.entries(CONTRACT_STATUS).map(([value, [label]]) => ({
      label,
      test: (item) => item.contract_status === value,
    })),
    summary: (items) => `${totalOf(items)} deposited by brands. Labels show each contract's status.`,
    subheading: (item) => `${item.company_name || item.user_email} for ${item.influencer_name || 'a creator'}`,
    badge: (item) =>
      item.contract_status && <StatusBadge labels={CONTRACT_STATUS} status={item.contract_status} />,
  },
  payouts: {
    ...contractPayment,
    title: 'Creator payouts',
    empty: 'No payouts yet. A creator is paid after the brand approves their proof.',
    filters: [],
    summary: (items) => `${totalOf(items)} released to creators`,
    subheading: (item) => `Paid to ${item.influencer_name || item.user_email}, ${day(item.created_at)}`,
  },
  warnings: {
    title: 'Chat warnings',
    empty: 'No blocked messages. When a brand or creator tries to share a phone number or email in chat, it shows here.',
    filters: [
      { label: 'To review', test: (item) => !item.reviewed_at },
      { label: 'Phone numbers', test: (item) => item.reason.includes('phone') },
      { label: 'Emails', test: (item) => item.reason.includes('email') },
    ],
    summary: () =>
      'These messages were not sent. If a number was split over several messages, its earlier parts were already sent.',
    heading: (item) => `${senderOf(item)} tried to share ${WARNING_REASONS[item.reason]}`,
    subheading: (item) =>
      `${item.sender_role === 'business' ? 'Brand' : 'Creator'}, ${new Date(item.created_at).toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}`,
    badge: (item) =>
      item.reviewed_at ? <Badge variant="neutral">Reviewed</Badge> : <Badge variant="danger">To review</Badge>,
    body: (item, _related, reload) => (
      <>
        <TextBlock label="Blocked message">{item.message_text}</TextBlock>
        <Facts
          rows={[
            ['Sent by', `${senderOf(item)} (${item.sender_email})`],
            ['Meant for', item.sender_role === 'business' ? item.influencer_name : item.company_name],
            ['Campaign', item.campaign_title],
            ['Blocked messages from this account', item.sender_total],
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {!item.reviewed_at && <ReviewButton id={item.id} onReviewed={reload} />}
          <Link to={`/messages/${item.collaboration_id}`} className={linkClass}>
            Open conversation
          </Link>
          <Link to={`/messages/support/${item.sender_id}`} className={linkClass}>
            Message {senderOf(item)}
          </Link>
        </div>
      </>
    ),
  },
};

// Lists the records behind one of the admin dashboard cards. Each row opens to show its full details.
export default function AdminDetailsDialog({ section, onClose }) {
  const config = SECTIONS[section];
  const dialogRef = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let ignore = false;
    api
      .get(`/admin/details/${section}`)
      .then((res) => !ignore && setData(res.data))
      .catch((err) => !ignore && setError(err.message || 'Could not load these details.'));
    return () => {
      ignore = true;
    };
  }, [section, attempt]);

  const reload = () => {
    setError('');
    setAttempt((count) => count + 1);
  };

  const items = data?.items || [];
  // Only offer filters that match something
  const filters = [{ label: 'All', test: () => true }, ...config.filters]
    .map((option) => ({ ...option, matches: items.filter(option.test) }))
    .filter((option) => option.label === 'All' || option.matches.length > 0);
  const shown = filters.find((option) => option.label === filter)?.matches || items;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="w-[calc(100%-2rem)] max-w-3xl p-0 overflow-hidden rounded-2xl border border-surface-border bg-surface-panel text-sm text-ink-secondary shadow-2xl backdrop:bg-ink-primary/60"
    >
      <div className="flex flex-col max-h-[85vh]">
        <div className="p-5 sm:px-6 border-b border-surface-border space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="admin-details-title" className="text-xl font-bold text-ink-primary">
                {config.title}
              </h2>
              {config.summary && items.length > 0 && <p>{config.summary(items)}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="p-2 -m-1 rounded-lg text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {filters.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {filters.map(({ label, matches }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={filter === label}
                  onClick={() => setFilter(label)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    filter === label
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : 'bg-white border-surface-border text-ink-secondary hover:border-brand-600'
                  }`}
                >
                  {label} ({matches.length})
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-y-auto min-h-0">
          {error ? (
            <div role="alert" className="p-6 space-y-3">
              <p className="text-rose-800">{error}</p>
              <Button
                variant="outline"
                onClick={reload}
              >
                Try again
              </Button>
            </div>
          ) : !data ? (
            <p role="status" className="p-6">
              Loading details...
            </p>
          ) : items.length === 0 ? (
            <p className="p-6">{config.empty}</p>
          ) : (
            <ul className="divide-y divide-surface-border">
              {shown.map((item) => (
                <li key={config.key ? config.key(item) : item.id}>
                  <details className="group">
                    <summary className="flex items-center gap-3 px-5 sm:px-6 py-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-surface-subtle focus-visible:-outline-offset-2">
                      <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink-primary break-words">{config.heading(item)}</p>
                          <p className="text-xs text-ink-muted break-words">{config.subheading(item)}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          {config.amount && (
                            <span className="font-semibold text-ink-primary">{config.amount(item)}</span>
                          )}
                          {config.badge?.(item)}
                        </div>
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className="w-4 h-4 flex-shrink-0 text-ink-muted group-open:rotate-180"
                      />
                    </summary>
                    <div className="px-5 sm:px-6 pt-2 pb-5 space-y-4">{config.body(item, data.related, reload)}</div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
