import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const IS_DEV = import.meta.env.DEV;
const DEMO_ACCOUNTS = IS_DEV ? [
  {
    email: 'learner@strata.edu',
    password: 'password123',
    name: 'Liam Learner',
    role: 'learner',
    label: 'Learner Account'
  },
  {
    email: 'creator@strata.edu',
    password: 'password123',
    name: 'Cora Creator',
    role: 'creator',
    label: 'Creator Studio'
  },
  {
    email: 'admin@strata.edu',
    password: 'password123',
    name: 'Alex Admin',
    role: 'admin',
    label: 'Admin Dashboard'
  }
] : [];

const PROMO_SLIDES = [
  {
    title: 'Unlock the Art of Curriculum Design',
    text: 'Strata empowers you to structure, visualize, and publish high-fidelity learning programs that engage and educate.'
  },
  {
    title: 'Distraction-Free Creator Workspaces',
    text: 'A clean, typography-focused studio environment to upload syllabus elements, manage content, and review discussions.'
  },
  {
    title: 'Advanced Learner Analytics',
    text: 'Keep track of module completion rates, student enrollments, and interactive performance markers in real time.'
  }
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoAccountToCreate, setDemoAccountToCreate] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const { login, signUp } = useAuth();
  const navigate = useNavigate();

  // Rotate promotion slides
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setDemoAccountToCreate(null);

    try {
      setLoading(true);
      await login(email, password);
      navigate('/');
    } catch (err) {
      // Check if this is one of our demo accounts
      const matchedDemo = DEMO_ACCOUNTS.find(
        (a) => a.email.toLowerCase() === email.toLowerCase() && a.password === password
      );

      if (matchedDemo && (err.message?.includes('Invalid login credentials') || err.message?.includes('invalid_credentials'))) {
        setDemoAccountToCreate(matchedDemo);
        setError('This demo account is not registered in your Supabase project yet.');
      } else {
        setError(err.message || 'Failed to log in. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSelect = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
    setError('');
    setDemoAccountToCreate(null);
  };

  const handleAutoCreate = async () => {
    if (!demoAccountToCreate) return;
    setError('');
    setLoading(true);

    try {
      const { email: demoEmail, password: demoPassword, name: demoName, role: demoRole } = demoAccountToCreate;
      // 1. Sign up user with the correct role
      await signUp(demoEmail, demoPassword, demoName, demoRole);
      // 2. Automatically log in user
      await login(demoEmail, demoPassword);
      setDemoAccountToCreate(null);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to auto-create and log in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-container auth-page-screen" style={{ position: 'relative', overflowX: 'hidden' }}>
      {/* Blueprint Grid Background */}
      <div className="landing-grid-bg"></div>

      {/* Ambient Soft Glows */}
      <div className="landing-glow landing-glow--1"></div>
      <div className="landing-glow landing-glow--2"></div>
      <div className="landing-glow landing-glow--3"></div>

      {/* Ambient Glow Blobs */}
      <div className="auth-glow-blob auth-blob-1"></div>
      <div className="auth-glow-blob auth-blob-2"></div>
      <div className="auth-glow-blob auth-blob-3"></div>

      {/* Left side: Editorial promotional panel */}
      <div className="auth-side-panel">
        <div className="auth-side-panel__pattern"></div>
        <div className="auth-side-panel__content">
          <div className="auth-side-panel__logo">
            Str<em>a</em>ta
          </div>

          <div className="auth-side-panel__slides">
            {PROMO_SLIDES.map((slide, idx) => (
              <div
                key={idx}
                className={`auth-side-panel__slide ${idx === activeSlide ? 'active' : ''}`}
              >
                <h2>{slide.title}</h2>
                <p>{slide.text}</p>
              </div>
            ))}
          </div>

          <div className="auth-side-panel__indicator-row">
            {PROMO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                className={`auth-side-panel__indicator ${idx === activeSlide ? 'active' : ''}`}
                onClick={() => setActiveSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          <div className="auth-side-panel__footer">
            © 2026 Strata Inc. Premium Editorial Education Workspace.
          </div>
        </div>
      </div>

      {/* Right side: Auth forms */}
      <div className="auth-form-panel">
        <div className="auth-card" style={{ position: 'relative' }}>
          <div className="corner-bracket top-left"></div>
          <div className="corner-bracket top-right"></div>
          <div className="corner-bracket bottom-left"></div>
          <div className="corner-bracket bottom-right"></div>
          <div className="auth-card__header">
            <Link to="/" className="auth-card__logo-mobile">
              Str<em>a</em>ta
            </Link>
            <h1>Welcome back</h1>
            <p>Log in to continue your learning journey</p>
          </div>

          {error && (
            <div className="auth-card__error-container">
              <div className="auth-card__error">{error}</div>
              {demoAccountToCreate && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-full"
                  onClick={handleAutoCreate}
                  disabled={loading}
                  style={{ marginTop: '8px' }}
                >
                  {loading ? 'Creating demo user...' : `Auto-Create & Log In as ${demoAccountToCreate.role}`}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-card__form">
            <div className="auth-card__field">
              <label htmlFor="login-email">Email Address</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <path d="m22 6-10 7L2 6" />
                </svg>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="auth-card__field">
              <label htmlFor="login-password">Password</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="auth-card__password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full btn-lg auth-submit-btn" disabled={loading}>
              {loading ? (
                <span className="auth-spinner-loader"></span>
              ) : (
                'Log In'
              )}
            </button>
          </form>

          {/* Demo users panel */}
          {DEMO_ACCOUNTS.length > 0 && (
            <div className="auth-card__demo-panel">
              <div className="auth-card__demo-title">
                <span>Quick Demo Access</span>
              </div>
              <div className="auth-card__demo-grid">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.role}
                    type="button"
                    className={`auth-card__demo-btn ${email === demo.email ? 'active' : ''}`}
                    onClick={() => handleDemoSelect(demo)}
                  >
                    <span className="demo-role">{demo.label}</span>
                    <span className="demo-email">{demo.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="auth-card__footer">
            Don't have an account? <Link to="/signup">Sign up</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
