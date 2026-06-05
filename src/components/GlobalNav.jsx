import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, NavLink, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCourseContext } from '../context/CourseContext';
import { useProgress } from '../context/ProgressContext';
import Button from './ui/Button';

// Utility to flatten chapters
function flattenChapters(curriculum) {
  const list = [];
  if (!curriculum) return list;
  curriculum.forEach(mod => {
    if (mod.items) {
      mod.items.forEach(item => {
        list.push(item);
        if (item.subItems) {
          item.subItems.forEach(sub => {
            list.push(sub);
          });
        }
      });
    }
  });
  return list;
}

export default function GlobalNav() {
  const { user, logout } = useAuth();
  const { courses, isPro, upgradeToPro } = useCourseContext();
  const {
    getCourseProgress,
    isChapterCompleted,
    isChapterBookmarked,
    toggleChapterBookmark,
    getCourseCompletionRate,
    isEnrolled,
    xpStats,
    getLevelInfo,
  } = useProgress();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  const getResumeChapterId = useCallback((c) => {
    if (!c) return '';
    const { completed } = getCourseProgress(c.id);
    const flat = flattenChapters(c.curriculum);
    const incomplete = flat.find(item => !completed.includes(item.id));
    return incomplete ? incomplete.id : (flat[flat.length - 1]?.id || '');
  }, [getCourseProgress]);

  // Loading animation state for standard transitions
  const [loadProgress, setLoadProgress] = useState(100);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [glassMode, setGlassMode] = useState(() => localStorage.getItem('glass-mode') === 'true');

  const toggleGlassMode = () => {
    const next = !glassMode;
    setGlassMode(next);
    localStorage.setItem('glass-mode', String(next));
    document.body.classList.toggle('liquid-glass-mode', next);
    window.dispatchEvent(new Event('glass-mode-change'));
  };

  useEffect(() => {
    document.body.classList.toggle('liquid-glass-mode', glassMode);
  }, [glassMode]);

  const dropdownRef = useRef(null);
  const curriculumRef = useRef(null);

  const { pathname } = location;

  // Detect active layout mode
  const isLearningView = pathname.startsWith('/learn/');
  const isEditorView = pathname.startsWith('/editor/');
  const isExploreView = pathname === '/explore';
  const isDashboardView = pathname === '/dashboard';
  const isCourseDetailView = pathname.startsWith('/course/');

  const [prevPathname, setPrevPathname] = useState(pathname);

  useEffect(() => {
    if (pathname !== prevPathname) {
      const timer = setTimeout(() => {
        setPrevPathname(pathname);
        if (!isLearningView) {
          setIsTransitioning(true);
          setLoadProgress(15);
        }
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [pathname, prevPathname, isLearningView]);

  // Page load loading bar animation
  useEffect(() => {
    if (isTransitioning && loadProgress === 15) {
      const t1 = setTimeout(() => setLoadProgress(45), 80);
      const t2 = setTimeout(() => setLoadProgress(80), 160);
      const t3 = setTimeout(() => {
        setLoadProgress(100);
        setTimeout(() => setIsTransitioning(false), 200);
      }, 300);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [isTransitioning, loadProgress]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (curriculumRef.current && !curriculumRef.current.contains(e.target)) {
        setCurriculumOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setDropdownOpen(false);
      navigate('/login');
    } catch (err) {
      console.error('Failed to log out:', err);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // Get active course for learning view
  const courseId = isLearningView ? pathname.split('/learn/')[1]?.split('?')[0] : null;
  const course = useMemo(() => courses.find(c => c.id === courseId), [courses, courseId]);

  // Get active chapter details for learning view
  const urlChapterId = searchParams.get('ch');
  const allChapters = useMemo(() => (course ? flattenChapters(course.curriculum) : []), [course]);
  const activeChapter = useMemo(() => {
    if (allChapters.length === 0) return null;
    return allChapters.find(c => c.id === urlChapterId) || allChapters[0];
  }, [allChapters, urlChapterId]);

  // Find active chapter index and neighbors
  const activeIdx = useMemo(() => {
    if (!activeChapter) return -1;
    return allChapters.findIndex(c => c.id === activeChapter.id);
  }, [allChapters, activeChapter]);

  const nextChapter = activeIdx < allChapters.length - 1 ? allChapters[activeIdx + 1] : null;

  // Toggle bookmark
  const handleBookmarkToggle = () => {
    if (courseId && activeChapter) {
      toggleChapterBookmark(courseId, activeChapter.id);
    }
  };

  // Navigate to chapter
  const goToChapter = (item) => {
    if (!courseId) return;
    const isLocked = !isPro && item.locked;
    if (isLocked) {
      setShowCheckoutModal(true);
    } else {
      setSearchParams({ ch: item.id });
      setCurriculumOpen(false);
    }
  };

  const handleNextClick = () => {
    if (nextChapter) {
      goToChapter(nextChapter);
    }
  };

  // Find resume course for home page
  const resumeCourse = useMemo(() => {
    if (courses.length === 0) return null;
    return courses.find(c => {
      const rate = getCourseCompletionRate(c);
      return rate > 0 && rate < 100;
    }) || courses.find(c => getCourseCompletionRate(c) > 0);
  }, [courses, getCourseCompletionRate]);

  const resumeChapterId = useMemo(() => {
    if (!resumeCourse) return null;
    const { completed } = getCourseProgress(resumeCourse.id);
    const flat = flattenChapters(resumeCourse.curriculum);
    const incomplete = flat.find(item => !completed.includes(item.id));
    return incomplete ? incomplete.id : (flat[flat.length - 1]?.id || '');
  }, [resumeCourse, getCourseProgress]);

  const lvlInfo = useMemo(() => {
    if (!getLevelInfo || !xpStats) return { level: 1, title: 'Beginner', xpProgressInLevel: 0, xpNeededForNextLevel: 100, progressPercentage: 0 };
    return getLevelInfo(xpStats.totalXp || 0);
  }, [getLevelInfo, xpStats]);

  const dailyEarned = xpStats?.dailyEarned || 0;
  const dailyTarget = xpStats?.dailyTarget || 50;
  const dailyGoalPct = Math.min(100, Math.round((dailyEarned / dailyTarget) * 100));

  const [navBoostSecondsLeft, setNavBoostSecondsLeft] = useState(0);

  useEffect(() => {
    if (!xpStats || !xpStats.boostExpiresAt) {
      const timer = setTimeout(() => {
        setNavBoostSecondsLeft(0);
      }, 0);
      return () => clearTimeout(timer);
    }
    const updateTimer = () => {
      const now = Date.now();
      const expires = new Date(xpStats.boostExpiresAt).getTime();
      const diff = Math.max(0, Math.ceil((expires - now) / 1000));
      setNavBoostSecondsLeft(diff);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => {
      clearInterval(interval);
    };
  }, [xpStats]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Editor View Course Detection
  const editorCourseId = isEditorView ? pathname.split('/editor/')[1] : null;
  const editorCourse = useMemo(() => courses.find(c => c.id === editorCourseId), [courses, editorCourseId]);

  // Explore page category parameters
  const categoryParam = searchParams.get('category') || 'All';
  const handleCategoryClick = (catName) => {
    const params = new URLSearchParams(searchParams);
    if (catName === 'All') {
      params.delete('category');
    } else {
      params.set('category', catName);
    }
    setSearchParams(params);
  };

  const hideNav = ['/login', '/signup'].includes(pathname) || (pathname === '/' && !user);
  if (hideNav) return null;

  // Determine progress bar properties
  let progressPct = 0;
  let showProgressLine = false;

  if (isLearningView && course) {
    progressPct = getCourseCompletionRate(course) || 0;
    showProgressLine = true;
  } else if (isTransitioning) {
    progressPct = loadProgress;
    showProgressLine = true;
  }

  return (
    <nav className="g-nav">
      {/* Dynamic Under-Nav Progress Line */}
      {showProgressLine && (
        <div
          className="g-nav__progress-line"
          style={{
            width: '100%',
            transform: `scaleX(${progressPct / 100})`,
            opacity: showProgressLine ? 1 : 0,
          }}
        />
      )}

      {/* Left Section: Logo & Back Action */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div className="g-nav__logo">
          <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
            Str<em>a</em>ta
          </Link>
        </div>

        {isLearningView && course && (
          <>
            <div style={{ width: '1px', height: '16px', background: 'var(--border)' }}></div>
            <Link
              to={`/course/${course.id}`}
              className="btn btn-ghost btn-sm"
              style={{ padding: '4px 8px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}
            >
              ← Back to course
            </Link>
          </>
        )}
      </div>

      {/* Center Section: Adaptive Modular Space */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        
        {/* 1. Learning Player Context */}
        {isLearningView && course && activeChapter && (
          <div ref={curriculumRef} className="nav-dropdown-container">
            <button
              className={`nav-dropdown-trigger ${curriculumOpen ? 'open' : ''}`}
              onClick={() => setCurriculumOpen(!curriculumOpen)}
            >
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                {activeChapter.title.includes('Chapter') || activeChapter.title.includes('Chapter') ? '' : 'Lesson: '}
              </span>
              {activeChapter.title}
              <svg width="10" height="6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {curriculumOpen && (
              <div className="nav-dropdown-menu">
                {course.curriculum?.map((mod) => (
                  <div key={mod.id}>
                    <div className="nav-dropdown-menu__module">
                      {mod.num}: {mod.title}
                    </div>
                    {mod.items?.map((item) => {
                      const isItemActive = activeChapter.id === item.id;
                      const isItemCompleted = isChapterCompleted(course.id, item.id);
                      const isItemLocked = !isPro && item.locked;
                      
                      return (
                        <div key={item.id}>
                          <div
                            className={`nav-dropdown-menu__item ${isItemActive ? 'active' : ''} ${isItemLocked ? 'locked' : ''}`}
                            onClick={() => goToChapter(item)}
                          >
                            <span className="nav-dropdown-menu__item-status">
                              {isItemCompleted ? (
                                <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className="nav-dropdown-menu__item-status completed">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                </svg>
                              ) : isItemLocked ? (
                                <svg width="10" height="10" fill="currentColor" viewBox="0 0 24 24" className="nav-dropdown-menu__item-status locked">
                                  <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 5a3 3 0 0 1 6 0v3H9V7zm3 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                                </svg>
                              ) : (
                                <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--text-light)' }} />
                              )}
                            </span>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.title}
                            </span>
                          </div>

                          {/* Subchapters if any */}
                          {item.subItems?.map((sub) => {
                            const isSubActive = activeChapter.id === sub.id;
                            const isSubCompleted = isChapterCompleted(course.id, sub.id);
                            const isSubLocked = !isPro && sub.locked;
                            
                            return (
                              <div
                                key={sub.id}
                                className={`nav-dropdown-menu__item ${isSubActive ? 'active' : ''} ${isSubLocked ? 'locked' : ''}`}
                                style={{ paddingLeft: '32px', fontSize: '11.5px' }}
                                onClick={() => goToChapter(sub)}
                              >
                                <span className="nav-dropdown-menu__item-status">
                                  {isSubCompleted ? (
                                    <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className="nav-dropdown-menu__item-status completed">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                    </svg>
                                  ) : isSubLocked ? (
                                    <svg width="8" height="8" fill="currentColor" viewBox="0 0 24 24" className="nav-dropdown-menu__item-status locked">
                                      <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 5a3 3 0 0 1 6 0v3H9V7zm3 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                                    </svg>
                                  ) : (
                                    <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--text-light)' }} />
                                  )}
                                </span>
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {sub.title}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. Course Editor Mode */}
        {isEditorView && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="nav-badge-outline" style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>Creator Hub</span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>
              {editorCourseId === 'new' ? 'Create New Course' : `Editing: ${editorCourse?.title || 'Course'}`}
            </span>
            {editorCourse && (
              <span className={`status ${editorCourse.status || 'draft'}`} style={{ fontSize: '9px', padding: '1px 5px', fontWeight: 700, borderRadius: '2px', background: 'var(--surface-raised)', border: '1px solid var(--border)' }}>
                {(editorCourse.status || 'draft').toUpperCase()}
              </span>
            )}
          </div>
        )}

        {/* 3. Explore Mode Categories quick pills */}
        {isExploreView && (
          <div className="nav-category-pills">
            {['All', 'Technology', 'Science', 'Design', 'Business'].map(cat => (
              <button
                key={cat}
                className={`nav-category-pill ${categoryParam === cat ? 'active' : ''}`}
                onClick={() => handleCategoryClick(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* 4. Creator Studio Dashboard Mode */}
        {isDashboardView && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="nav-badge-outline">Creator Studio</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Manage your curricula and view enrolled analytics.
            </span>
          </div>
        )}

        {/* 5. Course Detail Mode */}
        {isCourseDetailView && course && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>
              {course.title}
            </span>
            <span style={{ color: 'var(--text-light)' }}>·</span>
            <Link
              to={`/learn/${course.id}?ch=${getResumeChapterId(course)}`}
              className="btn btn-primary btn-sm"
              style={{ padding: '2px 8px', fontSize: '11px', borderRadius: '3px', fontWeight: 600 }}
            >
              {isEnrolled(course.id) ? 'Resume Course' : 'Start Course'}
            </Link>
          </div>
        )}

        {/* 6. Student Dashboard Mode - Center Stats Capsule */}
        {pathname === '/' && (
          <div className="nav-stats-capsule">
            {/* Level & Title */}
            <div className="nav-stats-item nav-stats-level" title={`${xpStats?.totalXp || 0} Total XP`}>
              <span className="nav-stats-badge-lvl">Lvl {lvlInfo.level}</span>
              <span className="nav-stats-text">{lvlInfo.title}</span>
            </div>
            
            <div className="nav-stats-separator"></div>

            {/* Streak */}
            <div className={`nav-stats-item nav-stats-streak ${xpStats?.streakCount > 0 ? 'active' : ''}`} title="Daily Streak">
              <svg className="nav-stats-streak-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.657 16.657c-2.343 2.344-6.143 2.344-8.486 0-2.343-2.344-2.343-6.143 0-8.486l4.243-4.243a.5.5 0 01.707 0l4.243 4.243c2.343 2.344 2.343 6.143 0 8.486z" fill={xpStats?.streakCount > 0 ? "#F97316" : "currentColor"} />
                <path d="M12 16a4 4 0 002.5-7.1C13.8 9.5 13 10.5 13 11.5c0 .6-.4 1-1 1s-1-.4-1-1c0-1.3.8-2.5 1.8-3.1C10.5 9 10 10.5 10 11.5A2 2 0 0012 16z" fill="#FFF" opacity="0.9" />
              </svg>
              <span className="nav-stats-text"><strong>{xpStats?.streakCount || 0}</strong> Day{xpStats?.streakCount !== 1 ? 's' : ''}</span>
            </div>

            <div className="nav-stats-separator"></div>

            {/* Daily XP Goal */}
            <div className="nav-stats-item nav-stats-goal" title="Daily XP Goal">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={dailyGoalPct >= 100 ? "success-text" : ""}>
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="4" fill={dailyGoalPct >= 100 ? "currentColor" : "none"} />
              </svg>
              <span className="nav-stats-text"><strong>{dailyEarned}/{dailyTarget}</strong> XP</span>
            </div>

            {navBoostSecondsLeft > 0 && (
              <>
                <div className="nav-stats-separator"></div>
                <div className="nav-stats-item nav-stats-boost active" title="XP Boost active!">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="boost-active-icon">
                    <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" />
                  </svg>
                  <span className="nav-stats-text timer-text">{formatTime(navBoostSecondsLeft)}</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* 7. Default widget (Home / other pages) - Quick Resume */}
        {pathname !== '/' && !isLearningView && !isEditorView && !isExploreView && !isDashboardView && !isCourseDetailView && resumeCourse && (
          <Link
            to={`/learn/${resumeCourse.id}?ch=${resumeChapterId}`}
            className="nav-resume-badge"
          >
            <span>Resume: <strong>{resumeCourse.title}</strong></span>
            <span className="nav-progress-badge">{getCourseCompletionRate(resumeCourse)}%</span>
          </Link>
        )}
      </div>

      {/* Right Section: Action Controls & User Links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        
        {/* Learning view custom controls */}
        {isLearningView && course && activeChapter && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            
            {/* Bookmark button */}
            <button
              onClick={handleBookmarkToggle}
              className="btn btn-ghost btn-sm"
              style={{
                padding: '6px',
                color: isChapterBookmarked(course.id, activeChapter.id) ? 'var(--accent)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Bookmark Chapter"
            >
              <svg width="16" height="16" fill={isChapterBookmarked(course.id, activeChapter.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
              </svg>
            </button>

            {/* Next Chapter action */}
            {nextChapter && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleNextClick}
                style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 600 }}
              >
                Next lesson →
              </Button>
            )}
          </div>
        )}

        {/* Regular navigation links (hidden in learning view) */}
        {!isLearningView && (
          <ul className="g-nav__links">
            <li><NavLink to="/explore" className={({ isActive }) => isActive ? 'active' : ''}>Explore</NavLink></li>
            <li><NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>Creator Studio</NavLink></li>
            {user?.role === 'admin' && <li><NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''} style={{ color: 'var(--error)' }}>Admin</NavLink></li>}
            <li><NavLink to="/design" className={({ isActive }) => isActive ? 'active' : ''}>Design</NavLink></li>
          </ul>
        )}

        {/* Liquid Glass Experimental Mode Toggle */}
        <button 
          onClick={toggleGlassMode}
          className={`btn btn-sm glass-toggle-btn ${glassMode ? 'btn-primary' : 'btn-outline'}`}
          style={{
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: 700,
            padding: '5px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: glassMode ? 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)' : 'rgba(255,255,255,0.05)',
            color: glassMode ? '#ffffff' : 'var(--text-muted)',
            borderColor: glassMode ? 'transparent' : 'var(--border)',
            boxShadow: glassMode ? '0 0 15px rgba(99,102,241,0.45)' : 'none',
            whiteSpace: 'nowrap'
          }}
          title="Toggle Liquid Glass Experimental Mode"
        >
          <span style={{ fontSize: '12px' }}>💧</span>
          <span>Glass: {glassMode ? 'ON' : 'OFF'}</span>
        </button>

        {/* Profile Avatar & Dropdown */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          {user ? (
            <>
              <div
                className="g-nav__avatar"
                title={user.displayName || user.email}
                id="user-avatar"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                style={{ cursor: 'pointer' }}
              >
                {getInitials(user.displayName || user.email)}
              </div>
              {dropdownOpen && (
                <div className="avatar-dropdown">
                  <div className="avatar-dropdown__header">
                    <div className="avatar-dropdown__name">{user.displayName || 'User'}</div>
                    <div className="avatar-dropdown__email">{user.email}</div>
                  </div>
                  <div
                    className="avatar-dropdown__item"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/dashboard');
                    }}
                  >
                    Dashboard
                  </div>
                  <div
                    className="avatar-dropdown__item avatar-dropdown__item--danger"
                    onClick={handleLogout}
                  >
                    Sign Out
                  </div>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="modal-overlay" onClick={() => setShowCheckoutModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Upgrade to Pro</h3>
              <button className="modal-close-btn" onClick={() => setShowCheckoutModal(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <p className="modal-desc">
              Get instant lifetime access to all locked modules, chapters, and sub-chapters in <strong>{course?.title || 'this course'}</strong> and all other Strata courses.
            </p>
            <div className="modal-price-row">
              <span>Strata Pro Lifetime Access</span>
              <span>$49.00</span>
            </div>
            
            {/* Mock Credit Card Form */}
            <div className="modal-form">
              <div className="modal-field">
                <label>Card Number</label>
                <input type="text" placeholder="4111 2222 3333 4444" />
              </div>
              <div className="modal-row">
                <div className="modal-field">
                  <label>Expiry</label>
                  <input type="text" placeholder="MM/YY" />
                </div>
                <div className="modal-field">
                  <label>CVC</label>
                  <input type="text" placeholder="123" />
                </div>
              </div>
            </div>

            <Button variant="primary" fullWidth size="lg" onClick={() => { upgradeToPro(); setShowCheckoutModal(false); }}>
              Complete Checkout
            </Button>
            <p className="modal-footer-note">
              Secured mock checkout session. No real funds will be charged.
            </p>
          </div>
        </div>
      )}
    </nav>
  );
}
