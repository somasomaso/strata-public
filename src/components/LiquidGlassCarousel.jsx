import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import LiquidGlassSphere from './LiquidGlassSphere';

const CAROUSEL_ITEMS = [
  {
    id: 'snowy-rolly',
    title: 'Snowy Rolly',
    desc: 'Roll down a hill as a giant snowball. Escape the cold elements and learn physics-based motion.',
    creator: '@MOUFAREK',
    image: '/snowy_rolly.png',
    shape: 'droplet',
    courseId: 'biology-modeling' // will resolve to course or fallback
  },
  {
    id: 'transformers',
    title: 'Deep Learning & Transformers',
    desc: 'Master self-attention mechanisms, key-query scaling matrices, and multi-head attention weights.',
    creator: '@TURING_LABS',
    image: '/neural_network.png',
    shape: 'circle',
    courseId: 'deep-learning'
  },
  {
    id: 'alphafold',
    title: 'Structural Biology & AlphaFold',
    desc: 'Analyze 3D protein folding, Evoformer networks, and evolutionary sequence constraints.',
    creator: '@FRANKLIN_BIO',
    image: '/protein_structure.png',
    shape: 'droplet',
    courseId: 'protein-biology'
  },
  {
    id: 'typography',
    title: 'Typographic Layout Systems',
    desc: 'Develop high-fidelity editorial grid structures, visual contrast, and serif letterform pairings.',
    creator: '@VIGNELLI_STUDIOS',
    image: '/typographic_layout.png',
    shape: 'circle',
    courseId: 'editorial-design'
  },
  {
    id: 'epistemology',
    title: 'Philosophy of Epistemology',
    desc: 'Study the criteria for justified belief, empirical analysis, and rationalist human deduction.',
    creator: '@PLATO_ACADEMY',
    image: '/philosophy_temple.png',
    shape: 'droplet',
    courseId: 'epistemology'
  }
];

export default function LiquidGlassCarousel() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const autoRotateRef = useRef(null);

  // Auto rotation timer
  useEffect(() => {
    if (isHovered) {
      if (autoRotateRef.current) clearInterval(autoRotateRef.current);
      return;
    }

    autoRotateRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CAROUSEL_ITEMS.length);
    }, 8000);

    return () => {
      if (autoRotateRef.current) clearInterval(autoRotateRef.current);
    };
  }, [isHovered]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + CAROUSEL_ITEMS.length) % CAROUSEL_ITEMS.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % CAROUSEL_ITEMS.length);
  };

  const getPositionClass = (index) => {
    const total = CAROUSEL_ITEMS.length;
    const diff = (index - activeIndex + total) % total;

    if (diff === 0) return 'pos-active';
    if (diff === 1) return 'pos-next';
    if (diff === total - 1) return 'pos-prev';
    if (diff === 2) return 'pos-far-right';
    if (diff === total - 2) return 'pos-far-left';
    return 'pos-far-right'; // Fallback
  };

  const activeItem = CAROUSEL_ITEMS[activeIndex];

  const handleExplore = () => {
    // Navigate to course detail, fallback to explore page
    navigate(`/explore?q=${encodeURIComponent(activeItem.title)}`);
  };

  const handleAction = () => {
    navigate('/explore');
  };

  return (
    <div className="liquid-glass-space">
      {/* Ambient background blur orbs */}
      <div className="liquid-orb-glow liquid-orb-glow-1" />
      <div className="liquid-orb-glow liquid-orb-glow-2" />

      {/* Title/Eyebrow section */}
      <span className="landing-eyebrow" style={{ color: 'var(--accent-light)', opacity: 0.8, letterSpacing: '2px', marginBottom: '24px', zIndex: 5 }}>
        EXPERIMENTAL LIQUID GLASS WORKSPACE
      </span>

      {/* Carousel Container */}
      <div 
        className="liquid-carousel-container"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Navigation Buttons */}
        <button className="liquid-carousel-nav-btn btn-prev" onClick={handlePrev} title="Previous">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>

        {/* The Spheres */}
        {CAROUSEL_ITEMS.map((item, idx) => {
          const posClass = getPositionClass(idx);
          const isActive = posClass === 'pos-active';

          return (
            <div 
              key={item.id} 
              className={`liquid-glass-sphere-wrapper ${posClass}`}
              onClick={() => {
                if (!isActive) {
                  setActiveIndex(idx);
                }
              }}
            >
              <LiquidGlassSphere 
                image={item.image}
                isActive={isActive}
                shape={item.shape}
                details={item}
                onExplore={handleExplore}
                onAction={handleAction}
              />
            </div>
          );
        })}

        <button className="liquid-carousel-nav-btn btn-next" onClick={handleNext} title="Next">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* Active Sphere Detail Text */}
      <div className="glass-sphere-details">
        <h2 className="glass-sphere-details__title">{activeItem.title}</h2>
        <p className="glass-sphere-details__desc">{activeItem.desc}</p>
        <span className="glass-sphere-details__creator">{activeItem.creator}</span>

        {/* Curved row of action icons */}
        <div className="glass-sphere-controls-row">
          <button 
            className="glass-round-btn" 
            title="Search Category"
            onClick={handleExplore}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L18 12M18 12L13 7M18 12L13 17" />
            </svg>
          </button>
          <button 
            className="glass-round-btn" 
            title="Start Learning"
            onClick={handleExplore}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button 
            className="glass-round-btn" 
            title="Toggle Fullscreen"
            onClick={handleExplore}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L15 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15m11.25 5.25v-4.5m0 4.5h-4.5m4.5 0L15 15" />
            </svg>
          </button>
          <button 
            className="glass-round-btn" 
            title="Share Course"
            onClick={() => {
              alert(`Link to ${activeItem.title} copied to clipboard! (Mock Action)`);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          </button>
        </div>

        {/* Create with Genie / Main Action button below */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button className="glass-btn-pill-action" onClick={handleAction}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21L7.507 19.507M19.01 19.01l.707.707M15.364 3.636l.707-.707M3.636 15.364l-.707.707M21 12h-1M4 12H3m14.95-4.95l-.707.707M8.343 8.343l-.707-.707m1.214 7.643a6.002 6.002 0 118.486-8.486 6.002 6.002 0 01-8.486 8.486z" />
            </svg>
            <span>Create with Genie</span>
          </button>
        </div>
      </div>
    </div>
  );
}
