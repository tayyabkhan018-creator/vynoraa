import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import BazaarStreet from '../../components/landing/BazaarStreet';
import { api } from '../../services/api';

const STEPS = [
  { title: 'The shop asks', text: 'It posts what to film, the pay and the deadline.', colour: 'bg-[#ffe08a]' },
  { title: 'A creator visits', text: 'Their pitch is accepted and the payment is held.', colour: 'bg-[#f9bdd3]' },
  { title: 'The reel goes live', text: 'The shop approves it and the creator is paid.', colour: 'bg-[#bfe5d0]' },
];

const CAMPAIGN_BORDERS = ['border-[#c2185b]', 'border-[#16806f]', 'border-[#2f62c9]'];

const VIEWS_PER_RUPEE = 2.8;
const RUPEES_PER_CREATOR = 12000;

const button =
  'inline-flex items-center justify-center min-h-[52px] px-6 py-3 rounded-xl text-[17px] font-bold transition-colors';
const inkButton = `${button} bg-street-ink text-white hover:bg-street-ink-hover`;
const whiteButton = `${button} bg-white text-street-ink hover:bg-street-cream`;
const container = 'max-w-[1200px] mx-auto px-6';
const sectionTitle = 'font-display font-extrabold text-4xl md:text-[56px] leading-[1.06] tracking-tight text-balance';

function suggestDeliverables(budget) {
  if (budget >= 30000) return '2 video reels and 4 story mentions';
  if (budget >= 15000) return '1 video reel and 2 story shares';
  return '1 story with your link and tag';
}

function OpenCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let ignore = false;
    api
      .get('/campaigns')
      .then((res) => {
        if (ignore) return;
        setCampaigns((res.data?.campaigns || []).filter((c) => c.spots_left > 0).slice(0, 3));
        setStatus('ready');
      })
      .catch(() => {
        if (!ignore) setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (status === 'loading') {
    return (
      <div role="status" className="mt-8 grid md:grid-cols-3 gap-8">
        <span className="sr-only">Loading campaigns</span>
        {CAMPAIGN_BORDERS.map((border) => (
          <div key={border} className="h-56 bg-white/60 motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <p className="mt-6 text-lg">
        {status === 'error'
          ? "Campaigns couldn't load right now. Refresh the page to try again."
          : 'No open campaigns at the moment. Join as a creator and be ready for the next one.'}
      </p>
    );
  }

  return (
    <ul className="mt-8 grid md:grid-cols-3 gap-8">
      {campaigns.map((campaign, index) => (
        <li key={campaign.id} className={`border-t-[6px] ${CAMPAIGN_BORDERS[index]}`}>
          <Link to={`/campaigns/${campaign.id}`} className="group block pt-4">
            <h3 className="font-display font-bold text-[26px] leading-tight group-hover:underline underline-offset-4 decoration-2">
              {campaign.title}
            </h3>
            <p className="mt-2 text-[17px] leading-normal">
              {campaign.company_name}, {campaign.business_city}
              <br />
              {campaign.deliverable_summary}
            </p>
            <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
              <strong className="text-2xl">PKR {Number(campaign.budget_per_influencer).toLocaleString()}</strong>
              <span>
                {campaign.spots_left} {Number(campaign.spots_left) === 1 ? 'spot' : 'spots'} left
              </span>
            </p>
          </Link>
        </li>
      ))}
      {campaigns.length < 3 && (
        <li className={`bg-white p-7 flex flex-col items-start justify-between gap-5 ${campaigns.length === 1 ? 'md:col-span-2' : ''}`}>
          <div>
            <h3 className="font-display font-bold text-[26px] leading-tight">Have a shop of your own?</h3>
            <p className="mt-2 text-[17px] leading-normal max-w-md">
              Post a brief and local creators will send you their ideas.
            </p>
          </div>
          <Link to="/register?role=business" className={inkButton}>
            Register your business
          </Link>
        </li>
      )}
    </ul>
  );
}

function BudgetEstimator() {
  const [budget, setBudget] = useState(15000);
  const views = Math.round(budget * VIEWS_PER_RUPEE);
  const creators = Math.max(1, Math.floor(budget / RUPEES_PER_CREATOR));

  return (
    <div className={`${container} py-16 md:py-[76px] grid md:grid-cols-2 gap-10 md:gap-16 items-center`}>
      <div>
        <h2 className={sectionTitle}>What could your budget do?</h2>
        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-4 text-lg font-bold">
          <label htmlFor="budget">Your budget</label>
          <output htmlFor="budget">PKR {budget.toLocaleString()}</output>
        </div>
        <input
          id="budget"
          type="range"
          min="5000"
          max="60000"
          step="2500"
          value={budget}
          aria-valuetext={`PKR ${budget.toLocaleString()}`}
          onChange={(event) => setBudget(Number(event.target.value))}
          className="mt-1 w-full h-11 cursor-pointer accent-street-ink"
        />
        <p className="mt-3 max-w-md">
          A rough guide, not a promise. It assumes {VIEWS_PER_RUPEE} views for each rupee and about PKR{' '}
          {RUPEES_PER_CREATOR.toLocaleString()} for each creator.
        </p>
      </div>
      <div>
        <p className="font-display font-extrabold text-7xl lg:text-[112px] leading-none tracking-tight">
          {views.toLocaleString()}
        </p>
        <p className="text-xl font-bold">estimated views</p>
        <p className="mt-3 text-lg">
          From {creators} {creators === 1 ? 'creator' : 'creators'}, with a brief like {suggestDeliverables(budget)}.
        </p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  // Scroll to #section when navbar links like "/#calculator" are clicked
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [hash, key]);

  return (
    <div className="min-h-screen bg-white text-street-ink">
      <Navbar />

      <main>
        <section className="bg-street-sky text-center overflow-hidden">
          <div className={`${container} pt-10`}>
            <h1 className="font-display font-extrabold text-[42px] sm:text-6xl lg:text-[82px] leading-none tracking-tight text-balance">
              Put your street on everyone's phone
            </h1>
            <p className="mt-5 mx-auto max-w-[600px] text-xl leading-normal">
              Local creators film the shops they walk past every day. Businesses pay once they approve the post.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3">
              <Link to="/register?role=business" className={inkButton}>
                Launch a campaign
              </Link>
              <Link to="/campaigns" className={whiteButton}>
                Find paid campaigns
              </Link>
            </div>
          </div>
          {/* On narrow screens the street keeps its size and its edges run off screen */}
          <div className="mt-2 flex justify-center">
            <BazaarStreet className="block flex-none h-auto w-[max(100%,900px)]" />
          </div>
        </section>

        <section id="for-brands" className="scroll-mt-16">
          <div className={`${container} py-16 md:py-[76px]`}>
            <h2 className={sectionTitle}>How a shop gets its reel</h2>
            <ol className="mt-8 grid md:grid-cols-3 gap-5">
              {STEPS.map((step) => (
                <li key={step.title} className={`${step.colour} px-7 py-8`}>
                  <h3 className="font-display font-bold text-[28px] leading-tight">{step.title}</h3>
                  <p className="mt-1.5 text-[17px] leading-normal">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6">Payments are simulated during the pilot.</p>
          </div>
        </section>

        <section id="for-creators" className="scroll-mt-16 bg-street-cream">
          <div id="campaigns" className={`${container} scroll-mt-16 py-16 md:py-[68px]`}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <h2 className={sectionTitle}>Shops looking for creators</h2>
              <Link to="/campaigns" className="inline-flex items-center min-h-11 text-lg font-bold underline underline-offset-4 decoration-2">
                See all campaigns
              </Link>
            </div>
            <OpenCampaigns />
          </div>
        </section>

        <section id="calculator" className="scroll-mt-16 bg-[#f9bdd3]">
          <BudgetEstimator />
        </section>

        <section id="pricing" className="scroll-mt-16 bg-street-ink text-white">
          <div className={`${container} py-16 flex flex-wrap items-center justify-between gap-8`}>
            <h2 className={`${sectionTitle} max-w-[620px]`}>Businesses pay PKR 3,000 a month. Creators join free.</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/register?role=business" className={`${button} bg-street-sun text-street-ink hover:bg-[#ffe08a] focus-visible:outline-white`}>
                Register your business
              </Link>
              <Link to="/register?role=influencer" className={`${whiteButton} focus-visible:outline-white`}>
                Join as a creator
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer className="mt-0" />
    </div>
  );
}
