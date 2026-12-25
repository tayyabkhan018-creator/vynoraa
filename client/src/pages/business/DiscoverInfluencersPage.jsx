import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveUploadUrl } from '../../services/api';
import {
  Search,
  MapPin,
  Sparkles,
  ExternalLink,
  Coins,
  ArrowLeft,
  Filter,
  CheckCircle2
} from 'lucide-react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

export default function DiscoverInfluencersPage() {
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedNiche, setSelectedNiche] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');

  const fetchCreators = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedNiche !== 'All') params.append('niche', selectedNiche);
      if (selectedCity !== 'All') params.append('city', selectedCity);
      if (search.trim()) params.append('q', search.trim());

      const res = await api.get(`/profiles/influencers?${params.toString()}`);
      if (res.status === 'success' && res.data?.creators) {
        setCreators(res.data.creators);
      }
    } catch (err) {
      console.error('Fetch creators error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreators();
  }, [selectedNiche, selectedCity]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCreators();
  };

  return (
    <div className="min-h-screen bg-surface-ground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/business/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
              Discover Verified Micro-Creators
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Find hyper-local Pakistani content creators for your brand's next marketing campaign.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {creators.length} {creators.length === 1 ? 'Creator' : 'Creators'} Available
            </span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-panel p-4 rounded-xl border border-surface-border grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Keyword Search */}
          <form onSubmit={handleSearchSubmit} className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by creator name, @handle, or bio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary placeholder:text-ink-faint focus:border-brand-600"
            />
          </form>

          {/* Niche Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
            >
              <option value="All">All Niches</option>
              <option value="Fashion & Lifestyle">Fashion & Lifestyle</option>
              <option value="Food & Cafe Reviews">Food & Cafe Reviews</option>
              <option value="Beauty & Makeup">Beauty & Makeup</option>
              <option value="Tech & Gaming">Tech & Gaming</option>
              <option value="Travel & Vlogging">Travel & Vlogging</option>
            </select>
          </div>

          {/* City Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
            >
              <option value="All">All Cities</option>
              <option value="Peshawar">Peshawar</option>
              <option value="Islamabad">Islamabad</option>
              <option value="Rawalpindi">Rawalpindi</option>
              <option value="Lahore">Lahore</option>
              <option value="Karachi">Karachi</option>
            </select>
          </div>
        </div>

        {/* Creators Grid */}
        {loading ? (
          <div className="text-center py-16 text-xs text-ink-muted">
            Finding matching micro-creators...
          </div>
        ) : creators.length === 0 ? (
          <div className="bg-surface-panel p-12 text-center rounded-xl border border-surface-border">
            <Sparkles className="w-8 h-8 text-ink-muted mx-auto mb-2" />
            <h3 className="text-base font-bold text-ink-primary">No creators matched your criteria</h3>
            <p className="text-xs text-ink-muted mt-1">
              Try adjusting your search terms or filters to view more profiles.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {creators.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between hover:border-brand-500 transition-colors">
                <div>
                  {/* Header info */}
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-full border border-surface-border bg-surface-subtle overflow-hidden flex items-center justify-center flex-shrink-0">
                      {c.avatar_url ? (
                        <img src={resolveUploadUrl(c.avatar_url)} alt={c.full_name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-bold text-brand-600 text-lg">
                          {c.full_name ? c.full_name.charAt(0) : 'C'}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold text-ink-primary truncate">
                          {c.full_name}
                        </h3>
                        {c.is_verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 flex-shrink-0" />
                        )}
                      </div>
                      <span className="text-xs text-ink-muted block">@{c.username}</span>
                      <div className="mt-1 flex items-center gap-1 text-[12px] text-ink-secondary">
                        <MapPin className="w-3 h-3 text-ink-muted" />
                        <span>{c.city}</span>
                      </div>
                    </div>
                  </div>

                  {/* Niche & Rate */}
                  <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between">
                    <Badge variant="brand">{c.niche}</Badge>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      From PKR {Number(c.min_rate || 0).toLocaleString()}
                    </span>
                  </div>

                  {/* Bio */}
                  {c.bio && (
                    <p className="mt-3 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {c.bio}
                    </p>
                  )}

                  {/* Social Accounts */}
                  <div className="mt-4 pt-3 border-t border-surface-border space-y-1.5">
                    <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-faint block">
                      Connected Channels
                    </span>
                    {c.socials && c.socials.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {c.socials.map((s, idx) => (
                          <a
                            key={idx}
                            href={s.profile_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[12px] font-medium bg-surface-subtle hover:bg-surface-border text-ink-secondary rounded border border-surface-border transition-colors"
                          >
                            <span className="capitalize">{s.platform}</span>
                            <span className="text-ink-muted">({(Number(s.follower_count) || 0).toLocaleString()})</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[12px] text-ink-faint italic">No socials linked</span>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-surface-border flex justify-end">
                  <Link to="/business/dashboard" className="w-full">
                    <Button variant="outline" size="sm" className="w-full">
                      Invite to Campaign
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
