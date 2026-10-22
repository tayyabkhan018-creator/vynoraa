import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import {
  Search,
  MapPin,
  Calendar,
  Users,
  Building,
  ArrowRight,
  Filter
} from 'lucide-react';

export default function BrowseCampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== 'All') params.append('category', selectedCategory);
      if (selectedPlatform !== 'All') params.append('platform', selectedPlatform);
      if (selectedCity !== 'All') params.append('city', selectedCity);
      if (search.trim()) params.append('search', search.trim());

      const res = await api.get(`/campaigns?${params.toString()}`);
      if (res.status === 'success' && res.data?.campaigns) {
        setCampaigns(res.data.campaigns);
      }
    } catch (err) {
      console.error('Fetch campaigns error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [selectedCategory, selectedPlatform, selectedCity]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCampaigns();
  };

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
      <Navbar />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Title Header */}
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold text-ink-primary tracking-tight">
            Browse Brand Collaboration Campaigns
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Discover sponsored opportunities from local businesses in Peshawar, Islamabad, and across Pakistan.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-panel p-4 rounded-xl border border-surface-border grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Keyword Search */}
          <form onSubmit={handleSearchSubmit} className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by campaign title, brand, or keywords..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary placeholder:text-ink-faint focus:border-brand-600"
            />
          </form>

          {/* Platform Filter */}
          <div className="sm:col-span-2">
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
            >
              <option value="All">All Platforms</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="youtube">YouTube</option>
              <option value="multiple">Cross-Platform</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
            >
              <option value="All">All Categories</option>
              <option value="Fashion & Apparel">Fashion & Apparel</option>
              <option value="Food & Dining">Food & Dining</option>
              <option value="Beauty & Skincare">Beauty & Skincare</option>
              <option value="Tech & Electronics">Tech & Electronics</option>
              <option value="Fitness & Health">Fitness & Health</option>
              <option value="Travel & Hospitality">Travel & Hospitality</option>
            </select>
          </div>

          {/* City Filter */}
          <div className="sm:col-span-2">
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

        {/* Campaign Cards Grid */}
        {loading ? (
          <div className="text-center py-20 text-xs text-ink-muted">
            Loading available campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="bg-surface-panel p-12 text-center rounded-xl border border-surface-border">
            <h3 className="text-base font-bold text-ink-primary">No campaigns found</h3>
            <p className="text-xs text-ink-muted mt-1">
              Try broadening your category or city filters to discover more open deals.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {campaigns.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between hover:border-brand-500 transition-colors">
                <div>
                  {/* Category and Budget Header */}
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="brand">{c.category}</Badge>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      PKR {Number(c.budget_per_influencer).toLocaleString()}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-ink-primary line-clamp-2">
                    {c.title}
                  </h3>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                    <Building className="w-3.5 h-3.5 text-ink-muted" />
                    <span className="font-semibold text-ink-secondary">{c.company_name}</span>
                    <span>&bull;</span>
                    <MapPin className="w-3 h-3 text-ink-muted" />
                    <span>{c.business_city}</span>
                  </div>

                  <p className="mt-3 text-xs text-ink-secondary line-clamp-3 leading-relaxed">
                    {c.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-surface-border space-y-1.5 text-xs text-ink-muted">
                    <div className="flex items-center justify-between">
                      <span>Deliverables:</span>
                      <strong className="text-ink-secondary">{c.deliverable_summary}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Spots Left:</span>
                      <strong className="text-emerald-700">{c.spots_left} / {c.required_influencers} spots</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Deadline:</span>
                      <span>{new Date(c.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-surface-border">
                  <Link to={`/campaigns/${c.id}`} className="block">
                    <Button variant="primary" size="sm" className="w-full">
                      View Details & Apply
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
