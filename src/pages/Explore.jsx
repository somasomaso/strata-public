import { useState, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import CourseCard from '../components/CourseCard';
import { useCourseContext } from '../context/CourseContext';
import { useProgress } from '../context/ProgressContext';

// Compute a dynamic badge for a course based on its real stats relative to all courses
function getDynamicBadge(course, topEnrolled, topCompletion, newest) {
  if (course.id === topEnrolled?.id && course.enrolled > 0) return { variant: 'blue', text: 'Trending' };
  if (course.id === newest?.id) return { variant: 'green', text: 'New' };
  if (course.id === topCompletion?.id && course.completion_rate > 0) return { variant: 'orange', text: 'Top Rated' };
  return { variant: 'default', text: course.tag || 'Course' };
}

export default function Explore() {
  const [view, setView] = useState('list');
  const [sort, setSort] = useState('popular');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { courses } = useCourseContext();
  const { isEnrolled } = useProgress();

  const heroRef = useRef(null);
  const tickingRef = useRef(false);

  const handleMouseMove = (e) => {
    if (!heroRef.current || tickingRef.current) return;
    tickingRef.current = true;
    requestAnimationFrame(() => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        heroRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        heroRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      }
      tickingRef.current = false;
    });
  };

  const handleMouseLeave = () => {
    if (!heroRef.current) return;
    heroRef.current.style.setProperty('--mouse-x', '50%');
    heroRef.current.style.setProperty('--mouse-y', '50%');
  };

  const initialQ = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(initialQ);

  // Filter state
  const [filters, setFilters] = useState({
    categories: { Technology: false, Science: false, Design: false, Business: false, Mathematics: false, 'Creative Writing': false, Photography: false, Finance: false },
    levels: { Beginner: false, Intermediate: false, Advanced: false, 'All levels': false },
    durations: { 'Under 3 hours': false, '3 – 10 hours': false, '10+ hours': false },
    prices: { Free: false, Paid: false },
  });

  const [prevParams, setPrevParams] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || ''
  });

  const currentQ = searchParams.get('q') || '';
  const currentCat = searchParams.get('category') || '';

  if (currentQ !== prevParams.q || currentCat !== prevParams.category) {
    setPrevParams({ q: currentQ, category: currentCat });
    setSearchQuery(currentQ);
    
    // Sync filters
    const updatedCats = { ...filters.categories };
    Object.keys(updatedCats).forEach(k => {
      updatedCats[k] = currentCat ? k === currentCat : false;
    });
    setFilters(prev => ({
      ...prev,
      categories: updatedCats
    }));
  }

  const toggleFilter = (group, key) => {
    setFilters(prev => ({
      ...prev,
      [group]: { ...prev[group], [key]: !prev[group][key] },
    }));
  };

  const filtered = useMemo(() => {
    let list = [...courses];

    // Text search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c =>
        c.title.toLowerCase().includes(q) ||
        (c.tag || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.creator_name || '').toLowerCase().includes(q)
      );
    }

    // Category filter
    const activeCats = Object.keys(filters.categories).filter(k => filters.categories[k]);
    if (activeCats.length) list = list.filter(c => activeCats.includes(c.category));

    // Level filter
    const activeLevels = Object.keys(filters.levels).filter(k => filters.levels[k]);
    if (activeLevels.length) list = list.filter(c => activeLevels.includes(c.level));

    // Duration filter
    const activeDurs = Object.keys(filters.durations).filter(k => filters.durations[k]);
    if (activeDurs.length) {
      list = list.filter(c => {
        const hours = c.hours || 0;
        let matches = false;
        if (filters.durations['Under 3 hours'] && hours < 3) matches = true;
        if (filters.durations['3 – 10 hours'] && hours >= 3 && hours <= 10) matches = true;
        if (filters.durations['10+ hours'] && hours > 10) matches = true;
        return matches;
      });
    }

    // Price filter
    const activePrices = Object.keys(filters.prices).filter(k => filters.prices[k]);
    if (activePrices.length) {
      list = list.filter(c => {
        const curriculum = c.curriculum || [];
        const isPaid = curriculum.some(mod => (mod.items || []).some(item => item.locked || (item.subItems && item.subItems.some(sub => sub.locked))));
        if (filters.prices.Free && !isPaid) return true;
        if (filters.prices.Paid && isPaid) return true;
        return false;
      });
    }

    // Sort
    if (sort === 'popular') list = list.sort((a, b) => (b.enrolled || 0) - (a.enrolled || 0));
    else if (sort === 'newest') list = list.sort((a, b) => (a.id || '').localeCompare(b.id || ''));
    else if (sort === 'rated') list = list.sort((a, b) => (b.completion_rate || b.completionRate || 0) - (a.completion_rate || a.completionRate || 0));

    return list;
  }, [courses, filters, sort, searchQuery]);

  const topEnrolled = useMemo(() => {
    if (filtered.length === 0) return null;
    return [...filtered].sort((a, b) => (b.enrolled || 0) - (a.enrolled || 0))[0];
  }, [filtered]);

  const topCompletion = useMemo(() => {
    if (filtered.length === 0) return null;
    return [...filtered].sort((a, b) => (b.completion_rate || b.completionRate || 0) - (a.completion_rate || a.completionRate || 0))[0];
  }, [filtered]);

  const newest = useMemo(() => {
    if (filtered.length === 0) return null;
    return [...filtered].sort((a, b) => new Date(b.created_at || b.createdAt || 0) - new Date(a.created_at || a.createdAt || 0))[0];
  }, [filtered]);

  // Dynamic filter counts based on actual database courses
  const categoryCounts = useMemo(() => {
    const counts = { Technology: 0, Science: 0, Design: 0, Business: 0, Mathematics: 0, 'Creative Writing': 0, Photography: 0, Finance: 0 };
    courses.forEach(c => {
      if (c.category in counts) counts[c.category]++;
    });
    return counts;
  }, [courses]);

  const levelCounts = useMemo(() => {
    const counts = { Beginner: 0, Intermediate: 0, Advanced: 0, 'All levels': 0 };
    courses.forEach(c => {
      if (c.level in counts) counts[c.level]++;
    });
    return counts;
  }, [courses]);

  return (
    <div className="screen active explore-page-screen" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Blueprint Grid Background */}
      <div className="landing-grid-bg"></div>

      {/* Ambient Soft Glows */}
      <div className="landing-glow landing-glow--1"></div>
      <div className="landing-glow landing-glow--2"></div>
      <div className="landing-glow landing-glow--3"></div>

      {/* Ambient Glow Blobs */}
      <div className="page-glow-blob page-blob-1"></div>
      <div className="page-glow-blob page-blob-2"></div>
      <div className="page-glow-blob page-blob-3"></div>

      <div className="explore-layout">
        <aside className="explore-sidebar" style={{ position: 'relative' }}>
          <div className="corner-bracket top-left"></div>
          <div className="corner-bracket top-right"></div>
          <div className="corner-bracket bottom-left"></div>
          <div className="corner-bracket bottom-right"></div>
          {/* Search within explore */}
          <div className="explore-sidebar__search">
            <div className="g-nav__search">
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="Search courses…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                id="explore-search-input"
              />
            </div>
          </div>

          <FilterGroup
            title="Category"
            options={Object.keys(filters.categories).map(k => ({ label: k, count: categoryCounts[k], checked: filters.categories[k] }))}
            onToggle={i => toggleFilter('categories', Object.keys(filters.categories)[i])}
          />
          <FilterGroup
            title="Level"
            options={Object.keys(filters.levels).map(k => ({ label: k, count: levelCounts[k], checked: filters.levels[k] }))}
            onToggle={i => toggleFilter('levels', Object.keys(filters.levels)[i])}
          />
          <FilterGroup
            title="Duration"
            options={Object.keys(filters.durations).map(k => ({ label: k, checked: filters.durations[k] }))}
            onToggle={i => toggleFilter('durations', Object.keys(filters.durations)[i])}
          />
          <FilterGroup
            title="Price"
            options={Object.keys(filters.prices).map(k => ({ label: k, checked: filters.prices[k] }))}
            onToggle={i => toggleFilter('prices', Object.keys(filters.prices)[i])}
          />
        </aside>

        <main className="explore-main">
          {/* Explore Hero Showcase Section */}
          <div 
            className="explore-hero-clean"
            ref={heroRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* Grid intersections */}
            <div className="grid-intersection bottom-left"></div>
            <div className="grid-intersection bottom-right"></div>

            {/* Ambient Glow Blobs */}
            <div className="explore-hero-glow-blob explore-blob-1"></div>
            <div className="explore-hero-glow-blob explore-blob-2"></div>
            <div className="explore-hero-glow-blob explore-blob-3"></div>
            <div className="explore-hero-mouse-glow"></div>

            <div className="explore-hero-left">
              <span className="explore-hero-eyebrow">Catalog Directory</span>
              <h1 className="explore-hero-title">
                Find your next <em>specialization</em>.
              </h1>
              <p className="explore-hero-sub">
                Browse and filter premium interactive courses created by the community. Find structured paths, complete chapters, and build real expertise.
              </p>
              
              <div className="home-search-clean" style={{ maxWidth: '500px', marginTop: '8px' }}>
                <input
                  type="text"
                  placeholder="Search courses, tags, creators..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  id="explore-hero-search-input"
                />
                <button 
                  onClick={() => {}}
                  id="explore-hero-search-btn"
                >
                  Search
                </button>
              </div>
            </div>
          </div>

          <div className="explore-toolbar">
            <span className="et-count"><strong>{filtered.length}</strong> courses found{searchQuery && ` for "${searchQuery}"`}</span>
            <div className="et-right">
              <select
                className="sort-select"
                value={sort}
                onChange={e => setSort(e.target.value)}
                id="explore-sort-select"
              >
                <option value="popular">Most popular</option>
                <option value="newest">Newest first</option>
                <option value="rated">Highest rated</option>
              </select>
              <div className="view-toggle">
                <button
                  id="view-list-btn"
                  className={`view-btn ${view === 'list' ? 'active' : ''}`}
                  onClick={() => setView('list')}
                >≡ List</button>
                <button
                  id="view-grid-btn"
                  className={`view-btn ${view === 'grid' ? 'active' : ''}`}
                  onClick={() => setView('grid')}
                >⊞ Grid</button>
              </div>
            </div>
          </div>

          {view === 'list' ? (
            <div className="explore-list">
              {filtered.length === 0 && (
                <div className="empty-state">No courses match your filters.</div>
              )}
              {filtered.map(course => {
                const badge = getDynamicBadge(course, topEnrolled, topCompletion, newest);
                return (
                  <CourseCard
                    key={course.id}
                    id={course.id}
                    category={course.category}
                    tag={course.tag}
                    title={course.title}
                    desc={course.description}
                    creator={course.creator_name || 'Unknown'}
                    meta={`${course.modules || 0} modules · ${course.total_chapters || course.totalChapters || 0} chapters`}
                    level={course.level}
                    coverPhoto={course.cover_photo}
                    rightBadgeVariant={badge.variant}
                    rightBadgeText={badge.text}
                    enrollCount={course.enrolled}
                    view="list"
                    onClick={() => {
                      const enrolled = isEnrolled(course.id);
                      navigate(enrolled ? `/learn/${course.id}` : `/course/${course.id}`);
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="explore-grid">
              {filtered.length === 0 && (
                <div className="empty-state" style={{ gridColumn: '1/-1' }}>No courses match your filters.</div>
              )}
              {filtered.map(course => {
                const badge = getDynamicBadge(course, topEnrolled, topCompletion, newest);
                return (
                  <CourseCard
                    key={course.id}
                    id={course.id}
                    category={course.category}
                    tag={course.tag}
                    title={course.title}
                    desc={course.description}
                    creator={course.creator_name || 'Unknown'}
                    meta={`${course.modules || 0} modules · ${course.total_chapters || course.totalChapters || 0} chapters`}
                    level={course.level}
                    coverPhoto={course.cover_photo}
                    rightBadgeVariant={badge.variant}
                    rightBadgeText={badge.text}
                    enrollCount={course.enrolled}
                    view="grid"
                    onClick={() => {
                      const enrolled = isEnrolled(course.id);
                      navigate(enrolled ? `/learn/${course.id}` : `/course/${course.id}`);
                    }}
                  />
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function FilterGroup({ title, options, onToggle }) {
  return (
    <div className="filter-group">
      <div className="filter-group__title">{title}</div>
      {options.map((opt, i) => (
        <div className="filter-option" key={opt.label} onClick={() => onToggle(i)} id={`filter-${title.toLowerCase()}-${i}`}>
          <div className="fo-left">
            <div className={`fo-box ${opt.checked ? 'checked' : ''}`}></div>
            <span className="fo-label">{opt.label}</span>
          </div>
          {opt.count != null && <span className="fo-count">{opt.count}</span>}
        </div>
      ))}
    </div>
  );
}
