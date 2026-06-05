import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../components/ui/Badge';
import LiquidGlassCarousel from '../components/LiquidGlassCarousel';

const PREVIEW_CHAPTERS = [
  {
    id: 'ch-1',
    num: '01',
    title: 'Self-Attention Mechanisms',
    level: 'Advanced',
    category: 'Technology',
    desc: 'Self-attention is the foundational mechanism of transformer networks. It allows models to weigh the importance of different tokens dynamically, regardless of their distance in a sequence.',
    code: `// Self-Attention asserts scaling factor
const dK = key[0].length;
const scale = Math.sqrt(dK);
const rawScores = matmul(query, transpose(key));
const attentionWeights = softmax(divide(rawScores, scale));
return matmul(attentionWeights, value);`
  },
  {
    id: 'ch-2',
    num: '02',
    title: 'Protein Structure Prediction',
    level: 'Expert',
    category: 'Science',
    desc: 'AlphaFold predicts 3D structures of proteins by analyzing evolutionary history and structural constraints. It uses a specialized neural network block called the Evoformer.',
    code: `# Evoformer iteration step
msa_representation = MSARowAttentionWithPairBias(msa_representation, pair_representation)
pair_representation = OuterProductMean(msa_representation)
pair_representation = TriangleMultiplicationOuter(pair_representation)
return msa_representation, pair_representation`
  },
  {
    id: 'ch-3',
    num: '03',
    title: 'Typographic Contrast & Hierarchy',
    level: 'Intermediate',
    category: 'Design',
    desc: 'In layout design, contrast is the primary tool for directing visual flow. Establish structural hierarchy by pairing a high-character serif heading with a functional sans-serif body.',
    code: `/* Font pairing system variables */
:root {
  --font-display: 'Fraunces', Georgia, serif;
  --font-ui: 'Mulish', sans-serif;
  --letter-spacing-h1: -1.5px;
  --line-height-body: 1.65;
}`
  },
  {
    id: 'ch-4',
    num: '04',
    title: 'The Philosophy of Epistemology',
    level: 'General',
    category: 'Philosophy',
    desc: 'Epistemology studies the nature, origin, and limits of human knowledge. Contrast empirical justification with rationalism, examining the foundational criteria for beliefs.',
    code: `// Empirical vs. Rationalist assertion
const empiricallyJustified = (belief, evidence) => {
  return belief.claims.every(c => evidence.includes(c));
};`
  }
];

export default function Landing() {
  const navigate = useNavigate();
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const activeChapter = PREVIEW_CHAPTERS[activeChapterIndex];
  const [glassMode, setGlassMode] = useState(() => localStorage.getItem('glass-mode') === 'true');

  useEffect(() => {
    const handler = () => {
      setGlassMode(localStorage.getItem('glass-mode') === 'true');
    };
    window.addEventListener('glass-mode-change', handler);
    return () => window.removeEventListener('glass-mode-change', handler);
  }, []);

  // Auto rotate mockup preview item every 10 seconds unless clicked
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveChapterIndex((prev) => (prev + 1) % PREVIEW_CHAPTERS.length);
    }, 10000);
    return () => clearTimeout(timer);
  }, [activeChapterIndex]);

  return (
    <div className="landing-screen">
      {/* Blueprint Grid Background */}
      <div className="landing-grid-bg"></div>

      {/* Ambient Soft Glows */}
      <div className="landing-glow landing-glow--1"></div>
      <div className="landing-glow landing-glow--2"></div>
      <div className="landing-glow landing-glow--3"></div>

      {/* Editorial Landing Header */}
      <header className="landing-header">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="landing-logo">
          Str<em>a</em>ta
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button 
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/login')}
          >
            Log In
          </button>
          <button 
            className="btn btn-outline btn-sm glass-btn"
            onClick={() => navigate('/signup')}
          >
            Sign Up
          </button>
        </div>
      </header>

      {/* Hero Section */}
      {glassMode ? (
        <section className="landing-hero" style={{ display: 'block', padding: '40px 52px 80px', maxWidth: 'none', borderLeft: 'none', borderRight: 'none', background: '#ffffff' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '48px', zIndex: 10, position: 'relative' }}>
              <span className="landing-eyebrow" style={{ color: '#4f46e5' }}>The Editorial Education Workspace</span>
              <h1 className="landing-title" style={{ color: 'var(--text)', fontSize: '42px', maxWidth: '800px', marginTop: '16px' }}>
                Where structured knowledge meets <em>exquisite</em> typography.
              </h1>
              <p className="landing-sub" style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '600px', marginTop: '16px' }}>
                Strata is a high-fidelity learning platform designed to break free from the chaos of unstructured tutorials. Create, explore, and master comprehensive curricula written natively in Markdown.
              </p>
              <div className="landing-cta-group" style={{ marginTop: '24px' }}>
                <button 
                  className="btn btn-lg primary-glow-btn"
                  onClick={() => navigate('/login')}
                  id="landing-hero-cta"
                  style={{ background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)', border: 'none', boxShadow: '0 4px 20px rgba(99,102,241,0.2)' }}
                >
                  Continue to App →
                </button>
              </div>
            </div>
            
            <LiquidGlassCarousel />
          </div>
        </section>
      ) : (
        <section className="landing-hero">
          <div className="grid-intersection bottom-left"></div>
          <div className="grid-intersection bottom-right"></div>
          <div className="landing-hero__content fade-up">
            <span className="landing-eyebrow">The Editorial Education Workspace</span>
            <h1 className="landing-title">
              Where structured knowledge meets <em>exquisite</em> typography.
            </h1>
            <p className="landing-sub">
              Strata is a high-fidelity learning platform designed to break free from the chaos of unstructured tutorials. Create, explore, and master comprehensive curricula written natively in Markdown.
            </p>
            <div className="landing-cta-group">
              <button 
                className="btn btn-lg primary-glow-btn"
                onClick={() => navigate('/login')}
                id="landing-hero-cta"
              >
                Continue to App →
              </button>
              <a 
                href="#explore-more" 
                className="btn btn-lg btn-outline glass-btn"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('explore-more')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Learn More
              </a>
            </div>
          </div>

          {/* Live Mockup Window */}
          <div className="landing-mockup-wrapper fade-up fade-up-delay-1">
            <div className="landing-mockup-glow"></div>
            <div className="landing-mockup">
              <div className="corner-bracket top-left"></div>
              <div className="corner-bracket top-right"></div>
              <div className="corner-bracket bottom-left"></div>
              <div className="corner-bracket bottom-right"></div>
              <div className="mockup-header">
                <div className="mockup-dots">
                  <div className="mockup-dot active"></div>
                  <div className="mockup-dot"></div>
                  <div className="mockup-dot"></div>
                </div>
                <div className="mockup-title">CURRICULUM PLAYER PREVIEW</div>
                <div style={{ width: '30px' }}></div>
              </div>
              <div className="mockup-body">
                {/* Interactive sidebar list */}
                <div className="mockup-sidebar">
                  <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.5px', color: 'var(--text-light)', display: 'block', marginBottom: '4px' }}>
                    CHAPTERS
                  </span>
                  {PREVIEW_CHAPTERS.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className={`nav-dropdown-menu__item ${idx === activeChapterIndex ? 'active' : ''}`}
                      style={{ 
                        padding: '6px 8px', 
                        fontSize: '11px', 
                        background: idx === activeChapterIndex ? 'rgba(29, 78, 216, 0.08)' : 'transparent',
                        borderLeft: idx === activeChapterIndex ? '2px solid var(--accent)' : 'none',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                      onClick={() => setActiveChapterIndex(idx)}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--accent)', marginRight: '4px' }}>{ch.num}</span>
                      {ch.title.split(' ')[0]}...
                    </div>
                  ))}
                </div>
                {/* Interactive preview area */}
                <div className="mockup-content">
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <Badge variant="blue">{activeChapter.category}</Badge>
                    <Badge variant="default">{activeChapter.level}</Badge>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 600, margin: '4px 0' }}>
                    {activeChapter.title}
                  </h3>
                  <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>
                    {activeChapter.desc}
                  </p>
                  <div className="mockup-code-block">
                    <span style={{ fontSize: '9px', color: 'var(--text-light)', display: 'block', borderBottom: '1px solid rgba(0,0,0,0.04)', paddingBottom: '4px', marginBottom: '4px', fontFamily: 'monospace' }}>
                      PREVIEW_EXERCISE.JS
                    </span>
                    <pre style={{ margin: 0, overflowX: 'auto', color: 'var(--text)', whiteSpace: 'pre' }}>
                      <code>{activeChapter.code}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Three Column Value Propositions */}
      <section className="landing-features-section" id="explore-more">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="features-section-header fade-up">
          <span className="landing-eyebrow">Design Principles</span>
          <h2 className="features-section-title">Built with strict geometric purpose</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '12px', fontSize: '15px', fontWeight: 300 }}>
            Every component in Strata follows strict layout proportions. We believe that visually calm screens build mental clarity.
          </p>
        </div>

        <div className="landing-features-grid">
          <div className="landing-feature-card fade-up fade-up-delay-1">
            <div className="feature-icon-wrapper">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-16.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-16.25v14.25" />
              </svg>
            </div>
            <h3 className="feature-card-title">High-Fidelity Curricula</h3>
            <p className="feature-card-desc">
              Organized module paths, chapters, and nested sub-chapters. Easily bookmark lessons, track overall completion percentages, and visualize your progress on a dynamic linear timeline.
            </p>
          </div>

          <div className="landing-feature-card fade-up fade-up-delay-2">
            <div className="feature-icon-wrapper">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" />
              </svg>
            </div>
            <h3 className="feature-card-title">Author in Markdown</h3>
            <p className="feature-card-desc">
              Write rich educational material effortlessly. Our Creator Studio supports nested course builders and Markdown editing with instant split-pane previews, directly synchronized with Supabase.
            </p>
          </div>

          <div className="landing-feature-card fade-up fade-up-delay-3">
            <div className="feature-icon-wrapper">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z" />
              </svg>
            </div>
            <h3 className="feature-card-title">In-Context Discussions</h3>
            <p className="feature-card-desc">
              Every chapter has its own nested thread. Ask questions, clarify details, and review code responses with other learners and creators directly within the lesson player workspace.
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Split Side-by-Side Comparison */}
      <section className="interactive-comparison-section">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="features-section-header fade-up">
          <span className="landing-eyebrow">Workspaces</span>
          <h2 className="features-section-title">Designed for both sides of education</h2>
        </div>

        <div className="comparison-grid fade-up">
          <div className="comparison-pane">
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="comparison-pane-header">
              <span className="section-label" style={{ color: 'var(--accent)' }}>FOR LEARNERS</span>
              <h3 className="comparison-pane-title">A focused screen for absorbing context</h3>
              <p className="comparison-pane-desc">
                No ads, no clickbait thumbnails, and no distracting notifications. Just a clean serif reading column, code playgrounds, and direct peer support.
              </p>
            </div>
            <ul className="comparison-checklist">
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Track completion percentage across nested modules
              </li>
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Bookmark active chapters and jump back instantly
              </li>
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Participate in localized Q&A discussions on each page
              </li>
            </ul>
            <button 
              className="btn btn-outline" 
              style={{ alignSelf: 'flex-start', marginTop: '16px' }}
              onClick={() => navigate('/login')}
            >
              Start Learning
            </button>
          </div>

          <div className="comparison-pane">
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="comparison-pane-header">
              <span className="section-label" style={{ color: 'var(--success)' }}>FOR CREATORS</span>
              <h3 className="comparison-pane-title">A structured studio to manifest ideas</h3>
              <p className="comparison-pane-desc">
                Organize your knowledge logically. Write text in rich Markdown, set module rules, assign level parameters, and oversee student feedback from a single analytics center.
              </p>
            </div>
            <ul className="comparison-checklist">
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Markdown-native visual curriculum builder
              </li>
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Real-time auto-saving schema backends
              </li>
              <li className="comparison-checklist-item">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Review and respond to localized student comments
              </li>
            </ul>
            <button 
              className="btn btn-primary" 
              style={{ alignSelf: 'flex-start', marginTop: '16px' }}
              onClick={() => navigate('/login')}
            >
              Open Creator Studio
            </button>
          </div>
        </div>
      </section>

      {/* Featured Courses Showcase */}
      <section className="landing-catalog-section">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="features-section-header fade-up">
          <span className="landing-eyebrow">Directory Preview</span>
          <h2 className="features-section-title">Popular paths on Strata</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '12px', fontSize: '15px', fontWeight: 300 }}>
            Jump straight into comprehensive programs written by experts across sciences, technology, and design.
          </p>
        </div>

        <div className="landing-catalog-grid fade-up">
          {/* Track 1 */}
          <div className="course-card" onClick={() => navigate('/login')}>
            <div>
              <span className="cc-tag">TECHNOLOGY</span>
              <h3 className="cc-title" style={{ fontSize: '16px', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
                Deep Learning & Transformer Architectures
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 16px', lineHeight: '1.5' }}>
                Master self-attention, key-query matrices, encoder-decoder stacks, and generative modeling weights.
              </p>
            </div>
            <div className="cc-footer">
              <div className="cc-meta">
                <span>12 chapters</span>
                <span>·</span>
                <span className="cc-level">Advanced</span>
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent)' }}>View Path →</span>
            </div>
          </div>

          {/* Track 2 */}
          <div className="course-card" onClick={() => navigate('/login')}>
            <div>
              <span className="cc-tag">SCIENCE</span>
              <h3 className="cc-title" style={{ fontSize: '16px', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
                Structural Biology & AlphaFold Modeling
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 16px', lineHeight: '1.5' }}>
                Analyze 3D protein folding, Evoformer attention biases, MSA structures, and coordinate mappings.
              </p>
            </div>
            <div className="cc-footer">
              <div className="cc-meta">
                <span>8 chapters</span>
                <span>·</span>
                <span className="cc-level">Expert</span>
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent)' }}>View Path →</span>
            </div>
          </div>

          {/* Track 3 */}
          <div className="course-card" onClick={() => navigate('/login')}>
            <div>
              <span className="cc-tag">DESIGN</span>
              <h3 className="cc-title" style={{ fontSize: '16px', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
                Typographic Hierarchy & Layout Design
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 16px', lineHeight: '1.5' }}>
                Develop editorial layout systems, grid structures, type pairing principles, and readability spacing.
              </p>
            </div>
            <div className="cc-footer">
              <div className="cc-meta">
                <span>6 chapters</span>
                <span>·</span>
                <span className="cc-level">Intermediate</span>
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent)' }}>View Path →</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pro Premium Upgrade Card */}
      <section className="landing-pricing-section">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="features-section-header fade-up">
          <span className="landing-eyebrow">Membership</span>
          <h2 className="features-section-title">One payment. Infinite knowledge.</h2>
        </div>

        <div className="pricing-glass-card fade-up">
          <div className="corner-bracket top-left"></div>
          <div className="corner-bracket top-right"></div>
          <div className="corner-bracket bottom-left"></div>
          <div className="corner-bracket bottom-right"></div>
          <div className="pricing-glow-highlight"></div>
          <span className="pricing-badge">LIFETIME ACCESS MEMBERSHIP</span>
          <div className="pricing-price">
            $49<span>.00</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '8px' }}>
            Pay once. Get lifetime credentials. Access all premium courses, updates, and templates forever.
          </p>

          <ul className="pricing-features-list">
            <li className="pricing-feature">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              Access all locked curriculum chapters
            </li>
            <li className="pricing-feature">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              Author and publish up to 50 active paths
            </li>
            <li className="pricing-feature">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              Interactive sandboxes & simulators
            </li>
            <li className="pricing-feature">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              Downloadable design reference templates
            </li>
          </ul>

          <button 
            className="btn btn-lg primary-glow-btn btn-full"
            onClick={() => navigate('/login')}
          >
            Get Lifetime Access Now
          </button>
          
          <p style={{ fontSize: '11px', color: 'var(--text-light)', marginTop: '16px' }}>
            No recurring billing. 30-day money-back guarantee.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="grid-intersection bottom-left"></div>
        <div className="grid-intersection bottom-right"></div>
        <div className="landing-footer-brand">
          <div className="landing-logo" style={{ fontSize: '18px' }}>
            Str<em>a</em>ta
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            © 2026 Strata Inc. Premium Editorial Education Workspace.
          </span>
        </div>
        <div className="landing-footer-links">
          <button 
            className="btn btn-ghost btn-sm" 
            style={{ fontSize: '13px', color: 'var(--text-muted)' }}
            onClick={() => navigate('/login')}
          >
            Explore Paths
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            style={{ fontSize: '13px', color: 'var(--text-muted)' }}
            onClick={() => navigate('/login')}
          >
            Creator Hub
          </button>
          <button 
            className="btn btn-ghost btn-sm" 
            style={{ fontSize: '13px', color: 'var(--text-muted)' }}
            onClick={() => navigate('/login')}
          >
            Upgrade
          </button>
        </div>
      </footer>
    </div>
  );
}
