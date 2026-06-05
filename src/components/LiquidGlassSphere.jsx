import { useRef, useEffect } from 'react';

export default function LiquidGlassSphere({ 
  image, 
  isActive, 
  shape = 'circle', 
  onClick, 
  details, 
  onExplore
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isActive) return;

    const el = containerRef.current;
    if (!el) return;

    const handleMouseMove = (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Normalized coordinates from -1 to 1
      const mx = (x / rect.width) * 2 - 1;
      const my = (y / rect.height) * 2 - 1;

      // Apply highly performant inline styles
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));

      // Apply subtle 3D tilt
      const rotateY = (mx * 12).toFixed(2); // max 12deg tilt
      const rotateX = (-my * 12).toFixed(2); // max 12deg tilt
      el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    };

    const handleMouseLeave = () => {
      el.style.setProperty('--mx', '0');
      el.style.setProperty('--my', '0');
      el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isActive]);

  const shapeClass = shape === 'droplet' ? 'shape-droplet' : '';

  return (
    <div 
      className={`glass-sphere-container ${shapeClass}`} 
      ref={containerRef}
      onClick={onClick}
    >
      {/* Specular Rim Glow */}
      <div className="glass-sphere__rim-glow" />

      {/* Mask holding the refracted image */}
      <div className="glass-sphere__mask">
        <img 
          src={image} 
          alt={details?.title || 'Course Orb'} 
          className="glass-sphere__image"
          draggable="false"
        />
      </div>

      {/* Inner Indentation Shadows for visual depth */}
      <div className="glass-sphere__inner-depth" />

      {/* Light Glare layer shifting with mouse */}
      <div className="glass-sphere__overlay-glare" />

      {/* Top Gloss Arc Reflection */}
      <div className="glass-sphere__gloss-reflection" />

      {/* Floating Explore Pill (Glassmorphic) */}
      {isActive && (
        <button 
          className="glass-float-explore"
          onClick={(e) => {
            e.stopPropagation();
            if (onExplore) onExplore();
          }}
          title="Explore Details"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L18 12M18 12L13 7M18 12L13 17" />
          </svg>
          <span>EXPLORE</span>
        </button>
      )}
    </div>
  );
}
