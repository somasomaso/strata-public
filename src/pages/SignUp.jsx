import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const PROMO_SLIDES = [
  {
    title: 'Begin Your Learning Odyssey',
    text: 'Create a free account to gain full access to Strata\'s catalog of masterfully curated training materials.'
  },
  {
    title: 'Publish Your Own Syllabus',
    text: 'Join as a Creator to draft interactive chapters, format beautiful code examples, and monetize your professional expertise.'
  },
  {
    title: 'Join a Dedicated Community',
    text: 'Interact directly with creators and peers in our integrated Q&A forums and course-specific discussions.'
  }
];

export default function SignUp() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('learner'); // 'learner' or 'creator'
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const { signUp } = useAuth();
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

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    if (password.length < 6) {
      return setError('Password must be at least 6 characters');
    }

    try {
      setLoading(true);
      await signUp(email, password, displayName, role);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to create account');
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
            <h1>Create your account</h1>
            <p>Start learning and building your skills today</p>
          </div>

          {error && <div className="auth-card__error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-card__form">
            
            {/* Role / Account Type Selector */}
            <div className="auth-card__field">
              <label>Join Strata as a</label>
              <div className="auth-card__role-selector">
                <button
                  type="button"
                  className={`auth-card__role-btn ${role === 'learner' ? 'active' : ''}`}
                  onClick={() => setRole('learner')}
                >
                  <div className="role-circle"></div>
                  <div className="role-details">
                    <span className="role-title">Learner</span>
                    <span className="role-desc">Enrolled student studying syllabus tracks</span>
                  </div>
                </button>
                <button
                  type="button"
                  className={`auth-card__role-btn ${role === 'creator' ? 'active' : ''}`}
                  onClick={() => setRole('creator')}
                >
                  <div className="role-circle"></div>
                  <div className="role-details">
                    <span className="role-title">Creator</span>
                    <span className="role-desc">Author designing and publishing curriculum</span>
                  </div>
                </button>
              </div>
            </div>

            <div className="auth-card__field">
              <label htmlFor="signup-name">Full Name</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <input
                  id="signup-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="John Doe"
                  required
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="auth-card__field">
              <label htmlFor="signup-email">Email Address</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <path d="m22 6-10 7L2 6" />
                </svg>
                <input
                  id="signup-email"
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
              <label htmlFor="signup-password">Password</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  autoComplete="new-password"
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

            <div className="auth-card__field">
              <label htmlFor="signup-confirm">Confirm Password</label>
              <div className="auth-card__input-wrapper">
                <svg className="auth-card__input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="signup-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="auth-card__password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? (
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
                'Sign Up'
              )}
            </button>
          </form>

          <div className="auth-card__footer">
            Already have an account? <Link to="/login">Log in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
