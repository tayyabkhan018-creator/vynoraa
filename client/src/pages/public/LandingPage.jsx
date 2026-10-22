import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import {
  ArrowRight,
  Sparkles,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Users,
  MapPin,
  TrendingUp,
  Sliders,
  DollarSign,
  PlayCircle
} from 'lucide-react';

export default function LandingPage() {
  // Live Thing: Interactive Collaboration Reach Calculator
  const [budget, setBudget] = useState(15000);
  const [selectedCategory, setSelectedCategory] = useState('Fashion & Apparel');

  // Computed metrics based on budget
  const estimatedReach = Math.round(budget * 2.8);
  const estimatedCreators = Math.max(1, Math.floor(budget / 12000));
  const suggestedDeliverable =
    budget >= 30000
      ? '2x Dedicated Video Reels + 4x Story Mentions'
      : budget >= 15000
      ? '1x Dedicated Video Reel + 2x Story Shares'
      : '1x Story Feature with Direct Link & Tag';

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-ink-primary tracking-tight leading-[1.1]">
              Micro-influencer marketing for Pakistan's growing brands.
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-ink-secondary leading-relaxed">
              VYNORA connects local businesses directly with authentic micro-creators in Peshawar, Islamabad, and Lahore for affordable, milestone-backed collaborations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/register">
                <Button size="lg" variant="primary">
                  Launch a Campaign
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Browse Active Deals
                </Button>
              </Link>
            </div>

            {/* Regional Proof Note */}
            <div className="mt-12 flex flex-wrap items-center gap-6 text-xs text-ink-muted border-t border-surface-border pt-6">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-600" />
                <span>Hyper-local Peshawar & KPK Focus</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Escrow Milestone Security</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>1,000 to 50,000 Follower Tiers</span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Thing: Interactive Campaign Reach Estimator */}
        <section id="calculator" className="bg-surface-panel border-y border-surface-border py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
                Estimate your local campaign reach.
              </h2>
              <p className="mt-2 text-ink-muted text-sm sm:text-base">
                Interactive planning tool for businesses: Select your industry and budget in PKR to project creator match count and audience impressions.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Controls Column */}
              <div className="lg:col-span-6 bg-surface-subtle p-6 sm:p-8 rounded-xl border border-surface-border space-y-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                    Industry Category
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {['Fashion & Apparel', 'Food & Dining', 'Beauty & Care', 'Tech & Media'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-colors ${
                          selectedCategory === cat
                            ? 'bg-white text-brand-600 border-brand-500 shadow-sm'
                            : 'bg-transparent text-ink-secondary border-surface-border hover:bg-white/60'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      Campaign Budget (PKR)
                    </label>
                    <span className="text-base font-bold text-ink-primary">
                      PKR {budget.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5000"
                    max="60000"
                    step="2500"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full h-2 bg-surface-border rounded-lg appearance-none cursor-pointer accent-brand-600"
                  />
                  <div className="flex justify-between text-[11px] text-ink-muted mt-1 font-mono">
                    <span>PKR 5,000</span>
                    <span>PKR 30,000</span>
                    <span>PKR 60,000</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-surface-border text-xs text-ink-muted">
                  Estimates are based on average micro-influencer engagement rates in urban Pakistan (Peshawar & Islamabad).
                </div>
              </div>

              {/* Live Output Projection Card */}
              <div className="lg:col-span-6 bg-surface-panel p-6 sm:p-8 rounded-xl border border-surface-border space-y-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 inline-block">
                  Projected ROI Output
                </span>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
                    <span className="text-xs text-ink-muted block font-medium">Estimated Impressions</span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-ink-primary mt-1 block">
                      ~{estimatedReach.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-emerald-600 mt-1 block font-medium">
                      High local engagement
                    </span>
                  </div>

                  <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
                    <span className="text-xs text-ink-muted block font-medium">Matched Creators</span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-ink-primary mt-1 block">
                      {estimatedCreators} {estimatedCreators === 1 ? 'Creator' : 'Creators'}
                    </span>
                    <span className="text-[11px] text-ink-secondary mt-1 block">
                      Targeting {selectedCategory}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
                  <span className="text-xs text-ink-muted block font-semibold uppercase tracking-wider mb-1">
                    Recommended Deliverables
                  </span>
                  <span className="text-sm font-semibold text-ink-primary block">
                    {suggestedDeliverable}
                  </span>
                </div>

                <Link to="/register" className="block">
                  <Button variant="primary" size="md" className="w-full">
                    Post This Campaign on VYNORA
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Live Campaign Showcase */}
        <section id="campaigns" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
              Featured opportunities in Peshawar.
            </h2>
            <p className="mt-2 text-ink-muted text-sm sm:text-base">
              Real brand campaigns open for verified local content creator pitches right now.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Live Seeded Campaign Card */}
            <Card className="hover:border-brand-500 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Badge variant="brand">Fashion & Apparel</Badge>
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    PKR 15,000 / Creator
                  </span>
                </div>

                <h3 className="text-lg font-bold text-ink-primary leading-snug">
                  Peshawari Winter Silk Collection Showcase
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  Posted by <strong className="text-ink-secondary">Peshawar Heritage Silk</strong> &bull; Peshawar
                </p>

                <p className="mt-4 text-xs text-ink-secondary line-clamp-3 leading-relaxed">
                  Looking for engaging micro-creators based in Peshawar to showcase our Winter Handwoven Silk Shawls. Video format focusing on craftsmanship and authentic styling.
                </p>

                <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-muted">
                  <span>Deliverables: 1 Reel + 2 Stories</span>
                  <span>2 Spots Total</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-surface-border">
                <Link to="/login" className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    Apply as Creator
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Simulated Additional Opportunity */}
            <Card className="hover:border-brand-500 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Badge variant="warning">Food & Cafe</Badge>
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    PKR 12,000 / Creator
                  </span>
                </div>

                <h3 className="text-lg font-bold text-ink-primary leading-snug">
                  Artisan Coffee & Breakfast Tasting
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  Posted by <strong className="text-ink-secondary">Roast & Bean Peshawar</strong> &bull; University Town
                </p>

                <p className="mt-4 text-xs text-ink-secondary line-clamp-3 leading-relaxed">
                  Inviting lifestyle and food creators for our weekend artisan brunch launch. Organic aesthetic with real reactions and ambience capture.
                </p>

                <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-muted">
                  <span>Deliverables: 1 Reel + Photo Set</span>
                  <span>3 Spots Total</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-surface-border">
                <Link to="/login" className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    Apply as Creator
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Call to post new campaign */}
            <div className="p-6 rounded-xl border border-dashed border-surface-border bg-surface-subtle/50 flex flex-col justify-between text-center items-center">
              <div className="my-auto">
                <Briefcase className="w-8 h-8 text-brand-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-ink-primary">Are you a Business?</h3>
                <p className="mt-2 text-xs text-ink-muted max-w-xs mx-auto">
                  Create your campaign in under 3 minutes. Review pitches and pay only when deliverables are verified.
                </p>
              </div>
              <Link to="/register" className="w-full mt-6">
                <Button variant="primary" size="sm" className="w-full">
                  Create Campaign
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="bg-surface-panel border-y border-surface-border py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
                Simple, milestone-backed collaborations.
              </h2>
              <p className="mt-2 text-ink-muted text-sm sm:text-base">
                Every step from proposal to proof submission is tracked transparently.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-xs font-mono font-bold text-brand-600 block mb-2">STAGE 1</span>
                <h3 className="text-lg font-bold text-ink-primary">Campaign & Proposal</h3>
                <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                  Brands publish structured deliverable requirements with fixed budgets. Micro-creators submit customized pitches and rates.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-xs font-mono font-bold text-brand-600 block mb-2">STAGE 2</span>
                <h3 className="text-lg font-bold text-ink-primary">Milestone Escrow Lock</h3>
                <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                  Upon proposal acceptance, campaign capacity is locked and funds are secured in simulated escrow to protect both parties.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-surface-subtle border border-surface-border">
                <span className="text-xs font-mono font-bold text-brand-600 block mb-2">STAGE 3</span>
                <h3 className="text-lg font-bold text-ink-primary">Proof Review & Payout</h3>
                <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                  Creators submit live post links and insight screenshots. Once reviewed and approved by the business, escrow is released directly to earnings.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="bg-brand-900 text-white rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Ready to elevate your local brand in Peshawar?
              </h2>
              <p className="mt-2 text-sm text-brand-200">
                Join verified local creators and businesses building genuine engagement without agency price tags.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/register">
                <Button size="md" variant="primary" className="bg-white text-brand-900 hover:bg-white/90">
                  Create Free Account
                </Button>
              </Link>
              <Link to="/login">
                <Button size="md" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
