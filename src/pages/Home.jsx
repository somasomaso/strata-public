import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Badge from '../components/ui/Badge';
import { useCourseContext } from '../context/CourseContext';
import LiquidGlassCarousel from '../components/LiquidGlassCarousel';
import { useAuth } from '../hooks/useAuth';
import { useProgress } from '../context/ProgressContext';

const SPARKS = [
  {
    text: "Simplicity is the ultimate sophistication. In design, every element must earn its place.",
    author: "Strata Editorial Team"
  },
  {
    text: "The best way to learn is to teach. By sharing knowledge, you clarify your own understanding.",
    author: "Richard Feynman"
  },
  {
    text: "A user interface is like a joke. If you have to explain it, it's not that good.",
    author: "Martin LeBlanc"
  },
  {
    text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.",
    author: "Martin Fowler"
  },
  {
    text: "Strict constraints breed true creativity. Limiting your choices focuses your mind.",
    author: "Strata Design Manual"
  }
];

const TechnologySVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#4F46E5' }}>
    <rect x="6" y="8" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2" />
    <path d="M14 18l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="24" y1="30" x2="34" y2="30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="36" cy="18" r="2.5" fill="currentColor" />
    <circle cx="30" cy="18" r="1.5" fill="currentColor" opacity="0.6" />
  </svg>
);

const ScienceSVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#059669' }}>
    <ellipse cx="24" cy="24" rx="20" ry="7" transform="rotate(30 24 24)" stroke="currentColor" strokeWidth="2" />
    <ellipse cx="24" cy="24" rx="20" ry="7" transform="rotate(90 24 24)" stroke="currentColor" strokeWidth="2" />
    <ellipse cx="24" cy="24" rx="20" ry="7" transform="rotate(150 24 24)" stroke="currentColor" strokeWidth="2" />
    <circle cx="24" cy="24" r="4.5" fill="currentColor" />
  </svg>
);

const DesignSVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#EC4899' }}>
    <path d="M8 32C14 14 34 14 40 32" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <rect x="6" y="30" width="4" height="4" fill="currentColor" stroke="currentColor" strokeWidth="1" />
    <rect x="22" y="15" width="4" height="4" fill="#FAF8F5" stroke="currentColor" strokeWidth="2" />
    <rect x="38" y="30" width="4" height="4" fill="currentColor" stroke="currentColor" strokeWidth="1" />
    <line x1="24" y1="17" x2="24" y2="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
    <circle cx="24" cy="8" r="3" fill="currentColor" />
    <path d="M12 28a16 16 0 0124 0" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
  </svg>
);

const BusinessSVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#D97706' }}>
    <line x1="8" y1="40" x2="42" y2="40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="8" y1="40" x2="8" y2="6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="24" y1="6" x2="24" y2="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
    <line x1="8" y1="23" x2="42" y2="23" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
    <path d="M8 32c8-2 14-12 20-14s10 4 14-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="42" cy="10" r="3.5" fill="currentColor" />
  </svg>
);

const MathematicsSVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#4F70E9' }}>
    <path d="M24 6l16 12v18L24 42 8 36V18L24 6z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="24" y1="6" x2="24" y2="42" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
    <line x1="8" y1="18" x2="40" y2="36" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
    <line x1="8" y1="36" x2="40" y2="18" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
    <circle cx="24" cy="6" r="3" fill="currentColor" />
    <circle cx="40" cy="18" r="3" fill="currentColor" />
    <circle cx="40" cy="36" r="3" fill="currentColor" />
    <circle cx="24" cy="42" r="3" fill="currentColor" />
    <circle cx="8" cy="36" r="3" fill="currentColor" />
    <circle cx="8" cy="18" r="3" fill="currentColor" />
    <circle cx="24" cy="24" r="4.5" fill="#FAF8F5" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const PhilosophySVG = () => (
  <svg width="40" height="40" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#6B7280' }}>
    <line x1="8" y1="40" x2="40" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="10" y="36" width="30" height="4" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1" />
    <line x1="16" y1="14" x2="16" y2="36" stroke="currentColor" strokeWidth="2" />
    <line x1="24" y1="14" x2="24" y2="36" stroke="currentColor" strokeWidth="2" />
    <line x1="32" y1="14" x2="32" y2="36" stroke="currentColor" strokeWidth="2" />
    <path d="M12 14h24v-4H12v4z" fill="currentColor" />
    <path d="M8 10c0-2.2 1.8-4 4-4h24c2.2 0 4 1.8 4 4H8z" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="16" cy="12" r="1.5" fill="#FAF8F5" />
    <circle cx="24" cy="12" r="1.5" fill="#FAF8F5" />
    <circle cx="32" cy="12" r="1.5" fill="#FAF8F5" />
  </svg>
);

const getCategoryIcon = (name) => {
  const n = name ? name.toLowerCase() : '';
  if (n.includes('tech')) return <TechnologySVG />;
  if (n.includes('science')) return <ScienceSVG />;
  if (n.includes('design')) return <DesignSVG />;
  if (n.includes('business')) return <BusinessSVG />;
  if (n.includes('math')) return <MathematicsSVG />;
  if (n.includes('phil')) return <PhilosophySVG />;
  return null;
};

const getCategoryColor = (name) => {
  const n = name ? name.toLowerCase() : '';
  if (n.includes('tech')) return '#6366f1';
  if (n.includes('science')) return '#10b981';
  if (n.includes('design')) return '#ec4899';
  if (n.includes('business')) return '#f59e0b';
  if (n.includes('math')) return '#4f70e9';
  if (n.includes('phil')) return '#6b7280';
  return '#3b82f6';
};

const getCategoryColorRGB = (name) => {
  const n = name ? name.toLowerCase() : '';
  if (n.includes('tech')) return '99, 102, 241';
  if (n.includes('science')) return '16, 185, 129';
  if (n.includes('design')) return '236, 72, 153';
  if (n.includes('business')) return '245, 158, 11';
  if (n.includes('math')) return '79, 112, 233';
  if (n.includes('phil')) return '107, 114, 128';
  return '59, 130, 246';
};

export default function Home() {
  const navigate = useNavigate();
  const { courses } = useCourseContext();
  const { user } = useAuth();
  const { getCourseCompletionRate, isEnrolled, xpStats, getLevelInfo, getCourseProgress, startDoubleXpBoost } = useProgress();
  const [searchQuery, setSearchQuery] = useState('');
  const boostTimerRef = useRef(null);
  const [glassMode, setGlassMode] = useState(() => localStorage.getItem('glass-mode') === 'true');
  const [demoLeagueOverride, setDemoLeagueOverride] = useState(null);
  const activeLeague = demoLeagueOverride || xpStats?.leagueName || 'Bronze League';

  useEffect(() => {
    const handler = () => {
      setGlassMode(localStorage.getItem('glass-mode') === 'true');
    };
    window.addEventListener('glass-mode-change', handler);
    return () => window.removeEventListener('glass-mode-change', handler);
  }, []);
  const [boostSecondsLeft, setBoostSecondsLeft] = useState(() => {
    if (!xpStats || !xpStats.boostExpiresAt) return 0;
    const now = Date.now();
    const expires = new Date(xpStats.boostExpiresAt).getTime();
    return Math.max(0, Math.ceil((expires - now) / 1000));
  });

  useEffect(() => {
    if (!xpStats || !xpStats.boostExpiresAt) {
      setBoostSecondsLeft(0); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    const expires = new Date(xpStats.boostExpiresAt).getTime();
    const updateTimer = () => {
      const diff = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      setBoostSecondsLeft(diff);
      if (diff <= 0) {
        clearInterval(boostTimerRef.current);
        boostTimerRef.current = null;
      }
    };
    boostTimerRef.current = setInterval(updateTimer, 1000);
    return () => {
      if (boostTimerRef.current) clearInterval(boostTimerRef.current);
    };
  }, [xpStats]);

  const formatTime = useMemo(() => (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }, []);

  // Auto-tracked daily goals with details for gamification
  const dailyGoals = useMemo(() => {
    const earned = xpStats?.dailyEarned || 0;
    const streak = xpStats?.streakCount || 0;
    return [
      { 
        type: 'subchapter', 
        label: 'Complete 1 subchapter', 
        completed: earned > 0,
        detail: earned > 0 ? '1/1' : '0/1'
      },
      { 
        type: 'xp', 
        label: 'Earn 50 XP today', 
        completed: earned >= 50,
        detail: `${Math.min(earned, 50)}/50 XP`
      },
      { 
        type: 'streak', 
        label: 'Maintain your streak', 
        completed: streak > 0,
        detail: `${streak} Day${streak === 1 ? '' : 's'}`
      }
    ];
  }, [xpStats?.dailyEarned, xpStats?.streakCount]);

  const goalsCompleted = dailyGoals.filter(g => g.completed).length;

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

  const [sparkIndex, setSparkIndex] = useState(() => {
    return new Date().getDate() % SPARKS.length;
  });
  const [widgetIndex, setWidgetIndex] = useState(0);



  const getInitials = useMemo(() => (name) => {
    if (!name) return '??';
    if (name.toLowerCase() === 'you') return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }, []);

  // Derive unique creators from real course data
  const uniqueCreators = useMemo(() => {
    const seen = new Set();
    return courses.reduce((acc, c) => {
      if (c.creator_id && !seen.has(c.creator_id)) {
        seen.add(c.creator_id);
        const creatorCourses = courses.filter(x => x.creator_id === c.creator_id);
        // Find most frequent category
        const cats = creatorCourses.map(x => x.category).filter(Boolean);
        const mainCategory = cats.length > 0 ? cats.sort((a,b) =>
          cats.filter(v => v===a).length - cats.filter(v => v===b).length
        ).pop() : 'General';
        
        // Sum total enrollments (mock/real)
        const totalEnrollments = creatorCourses.reduce((sum, x) => sum + (x.enrolled || 12), 0);

        acc.push({
          id: c.creator_id,
          name: c.creator_name || 'Unknown',
          initials: c.creator_initials || '??',
          courseCount: creatorCourses.length,
          mainCategory,
          learnersCount: totalEnrollments * 8 + 43
        });
      }
      return acc;
    }, []);
  }, [courses]);

  const isEmpty = courses.length === 0;

  // Enrolled courses (courses with user progress row)
  const enrolledCourses = useMemo(() => {
    if (!user) return [];
    return courses.filter(c => isEnrolled(c.id)).map(c => ({
      ...c,
      progressValue: getCourseCompletionRate(c)
    }));
  }, [courses, isEnrolled, getCourseCompletionRate, user]);

  // Featured course: the published course with highest enrollment
  const featuredCourse = useMemo(() => {
    const published = courses.filter(c => c.status === 'published');
    if (published.length === 0) {
      return courses[0] || null;
    }
    return [...published].sort((a, b) => (b.enrolled || 0) - (a.enrolled || 0))[0];
  }, [courses]);

  const categories = useMemo(() => {
    return [
      { name: 'Technology', desc: 'Software engineering, web development, data sciences, and algorithms.', count: courses.filter(c => c.category === 'Technology').length, color: 'rgba(29, 78, 216, 0.15)' },
      { name: 'Science', desc: 'Physics, chemistry, biology, genetics, and structural proteomics.', count: courses.filter(c => c.category === 'Science').length, color: 'rgba(5, 150, 105, 0.15)' },
      { name: 'Design', desc: 'Visual arts, UI/UX design, typography, layout, and brand strategy.', count: courses.filter(c => c.category === 'Design').length, color: 'rgba(236, 72, 153, 0.15)' },
      { name: 'Business', desc: 'Management, leadership, entrepreneurship, and economics.', count: courses.filter(c => c.category === 'Business').length, color: 'rgba(217, 119, 6, 0.15)' },
      { name: 'Mathematics', desc: 'Calculus, linear algebra, statistics, and discrete mathematics.', count: courses.filter(c => c.category === 'Mathematics').length, color: 'rgba(79, 70, 229, 0.15)' },
      { name: 'Philosophy', desc: 'Ethics, logical reasoning, cognitive science, and history of ideas.', count: courses.filter(c => c.category === 'Philosophy').length, color: 'rgba(107, 114, 128, 0.15)' }
    ];
  }, [courses]);

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSearchBtn = () => {
    if (searchQuery.trim()) navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    else navigate('/explore');
  };

  const getCourseLastActiveTime = useCallback((courseId) => {
    const prog = getCourseProgress(courseId);
    if (!prog) return 0;
    if (prog.last_updated) {
      return new Date(prog.last_updated).getTime();
    }
    const xpEntries = Object.values(prog.chapter_xp || {});
    if (xpEntries.length > 0) {
      const times = xpEntries.map(e => e.reportedAt ? new Date(e.reportedAt).getTime() : 0);
      return Math.max(...times);
    }
    const scoreEntries = Object.values(prog.chapter_scores || {});
    if (scoreEntries.length > 0) {
      const times = scoreEntries.map(e => e.reportedAt ? new Date(e.reportedAt).getTime() : 0);
      return Math.max(...times);
    }
    return 0;
  }, [getCourseProgress]);

  const lastActiveCourse = useMemo(() => {
    if (enrolledCourses.length === 0) return null;
    const sorted = [...enrolledCourses].sort((a, b) => {
      const timeA = getCourseLastActiveTime(a.id);
      const timeB = getCourseLastActiveTime(b.id);
      return timeB - timeA;
    });
    return sorted[0];
  }, [enrolledCourses, getCourseLastActiveTime]);

  const heroCardCourse = lastActiveCourse || featuredCourse;
  const userName = user ? (user.displayName || user.email?.split('@')[0] || 'Learner') : '';

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getGreetingMessage = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Ready to grow today?';
    if (hr < 17) return 'Perfect time for a learning break.';
    return 'Wind down with some premium reading.';
  };

  const getResumeChapter = useCallback((c) => {
    if (!c || !c.curriculum) return null;
    const { completed } = getCourseProgress(c.id);
    const flat = [];
    c.curriculum.forEach(mod => {
      if (mod.items) {
        mod.items.forEach(item => {
          flat.push(item);
          if (item.subItems) {
            item.subItems.forEach(sub => {
              flat.push(sub);
            });
          }
        });
      }
    });
    return flat.find(item => !completed.includes(item.id)) || flat[0] || null;
  }, [getCourseProgress]);

  const getCategoryClass = (category) => {
    if (!category) return '';
    const cat = category.toLowerCase();
    if (cat.includes('tech')) return 'tech';
    if (cat.includes('science')) return 'science';
    if (cat.includes('design')) return 'design';
    if (cat.includes('business')) return 'business';
    if (cat.includes('math')) return 'math';
    if (cat.includes('phil')) return 'phil';
    return '';
  };

  const weeklyEmbers = useMemo(() => {
    const today = new Date();
    const currentDayOfWeek = today.getDay();
    const normalizedDay = currentDayOfWeek === 0 ? 7 : currentDayOfWeek;
    const streak = xpStats?.streakCount || 0;
    const dailyEarned = xpStats?.dailyEarned || 0;

    const days = [
      { label: 'M', dayOffset: 1 - normalizedDay },
      { label: 'T', dayOffset: 2 - normalizedDay },
      { label: 'W', dayOffset: 3 - normalizedDay },
      { label: 'T', dayOffset: 4 - normalizedDay },
      { label: 'F', dayOffset: 5 - normalizedDay },
      { label: 'S', dayOffset: 6 - normalizedDay },
      { label: 'S', dayOffset: 7 - normalizedDay },
    ];

    return days.map(d => {
      const isToday = d.dayOffset === 0;
      let completed = false;
      if (isToday) {
        completed = dailyEarned > 0;
      } else if (d.dayOffset < 0) {
        completed = Math.abs(d.dayOffset) < streak;
      }
      return { label: d.label, isToday, completed };
    });
  }, [xpStats?.streakCount, xpStats?.dailyEarned]);

  const leaderboardData = useMemo(() => {
    const data = [
      { name: user?.displayName || user?.email?.split('@')[0] || 'You', xp: xpStats?.weeklyXp || 0, isUser: true },
      ...(xpStats?.competitors || [])
    ];
    return data.sort((a, b) => b.xp - a.xp).slice(0, 10);
  }, [user, xpStats?.weeklyXp, xpStats?.competitors]);

  const activeWidgets = useMemo(() => {
    const list = [];
    
    // 1. Resume Course Widget (if enrolled & active course exists)
    if (lastActiveCourse) {
      const resumeChapter = getResumeChapter(lastActiveCourse);
      const isComplete = lastActiveCourse.progressValue === 100;
      
      list.push({
        id: 'resume',
        type: 'resume',
        title: isComplete ? 'Path Completed' : 'Resume Path',
        subtitle: isComplete ? 'Celebration ✦' : 'Next Up',
        courseName: lastActiveCourse.title,
        chapterName: resumeChapter?.title || 'First Chapter',
        progress: lastActiveCourse.progressValue || 0,
        courseId: lastActiveCourse.id,
        isComplete,
        xpReward: resumeChapter?.maxXp || 100,
        duration: resumeChapter?.duration || '15m'
      });
    }

    // 2. New Course Promo Widget (promote a course they aren't enrolled in, or fallback to featured)
    const notEnrolled = courses.filter(c => !isEnrolled(c.id) && c.status === 'published');
    const promoCourse = notEnrolled[0] || featuredCourse || courses[0];
    if (promoCourse) {
      list.push({
        id: 'promo',
        type: 'promo',
        title: 'Featured Path',
        subtitle: 'New Release',
        courseName: promoCourse.title,
        description: promoCourse.description || 'Expand your horizons with this curated curriculum.',
        courseId: promoCourse.id,
        category: promoCourse.category,
        level: promoCourse.level
      });
    }

    // 3. Platform Event Widget (Weekly race alert based on live leaderboard standings)
    const userIndex = leaderboardData.findIndex(item => item.isUser);
    const userRank = userIndex !== -1 ? userIndex + 1 : 1;
    const currentLeague = activeLeague;
    
    let raceDesc;
    if (userRank <= 3) {
      raceDesc = `🏆 You are in the Promotion Zone (Rank #${userRank})! Maintain your standing to advance to the next league.`;
    } else if (userRank >= 8) {
      raceDesc = `⚠️ Caution: You are in the Demotion Zone (Rank #${userRank})! Earn more XP to prevent falling to a lower league.`;
    } else {
      raceDesc = `You are currently Safe (Rank #${userRank}). Earn more XP to reach the top 3 and promote!`;
    }

    list.push({
      id: 'event',
      type: 'event',
      title: 'Weekly Race',
      subtitle: 'Live Standings',
      eventName: `Rank #${userRank} in ${currentLeague}`,
      description: raceDesc,
      actionLabel: 'Check Standings',
      targetUrl: '#dashboard-leaderboard-widget'
    });

    // 4. Daily Spark (Inspirational Quotes)
    list.push({
      id: 'spark',
      type: 'spark',
      title: 'Daily Spark',
      subtitle: 'Daily Inspiration',
      quoteText: SPARKS[sparkIndex]?.text || 'Simplicity is the ultimate sophistication.',
      quoteAuthor: SPARKS[sparkIndex]?.author || 'Strata Team'
    });

    return list;
  }, [lastActiveCourse, courses, isEnrolled, featuredCourse, leaderboardData, xpStats, sparkIndex, getResumeChapter, activeLeague]);

  return (
    <div className="screen active home-page-screen" style={{ padding: 0, paddingTop: 'var(--nav-h)', position: 'relative', overflowX: 'hidden' }}>
      {/* Blueprint Grid Background */}
      <div className="landing-grid-bg"></div>

      {/* Ambient Soft Glows */}
      <div className="landing-glow landing-glow--1"></div>
      <div className="landing-glow landing-glow--2"></div>
      <div className="landing-glow landing-glow--3"></div>

      {/* 1. Minimalist Hero Showcase Section */}
      {glassMode ? (
        <div style={{ padding: '40px 32px 48px', background: '#ffffff', borderBottom: '1px solid rgba(0, 0, 0, 0.06)', position: 'relative' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '32px', zIndex: 10, position: 'relative' }}>
              <span className="home-hero-eyebrow" style={{ color: '#4f46e5', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700 }}>WELCOME BACK, {userName}</span>
              <h1 className="home-hero-title" style={{ color: 'var(--text)', fontSize: '38px', marginTop: '8px' }}>
                {getGreeting()}, <em>{userName}</em>.
              </h1>
              <p className="home-hero-sub" style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '600px', margin: '8px 0 16px', lineHeight: '1.6' }}>
                {getGreetingMessage()} Strata connects curious learners with expert creators.
              </p>
            </div>
            <LiquidGlassCarousel />
          </div>
        </div>
      ) : (
        <div 
          className="home-hero-clean"
          ref={heroRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Grid intersections */}
          <div className="grid-intersection bottom-left"></div>
          <div className="grid-intersection bottom-right"></div>

          {/* Ambient Glow Blobs */}
          <div className="hero-glow-blob blob-1"></div>
          <div className="hero-glow-blob blob-2"></div>
          <div className="hero-glow-blob blob-3"></div>
          <div className="hero-mouse-glow"></div>

          <div className="home-hero-left">
            <span className="home-hero-eyebrow">The Open Learning Platform</span>
            {user ? (
              <>
                <h1 className="home-hero-title">
                  {getGreeting()}, <em>{userName}</em>.
                </h1>
                <p className="home-hero-sub" style={{ fontSize: '18px', fontStyle: 'italic', fontFamily: 'var(--font-display)', color: 'var(--text-light)', marginTop: '8px', marginBottom: '16px' }}>
                  {getGreetingMessage()}
                </p>
              </>
            ) : (
              <h1 className="home-hero-title">
                Learn anything.<br />Teach anything.
              </h1>
            )}
            
            <p className="home-hero-sub">
              Strata connects curious learners with expert creators. Structured courses, clear paths,
              real knowledge — built by anyone, for everyone.
            </p>

            <div className="home-search-clean">
              <input
                type="text"
                placeholder="Search courses, tags, creators..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearch}
                id="hero-search-input"
              />
              <button onClick={handleSearchBtn} id="hero-search-btn">
                Search
              </button>
            </div>
          </div>

          <div className="home-hero-right">
            {isEmpty ? (
              <div className="home-hero-card" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', position: 'relative' }}>
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                  No courses published yet
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '20px', lineHeight: '1.5' }}>
                  Be the first to publish a high-quality curriculum on Strata.
                </p>
                <Link to="/signup" className="btn btn-primary btn-sm">
                  Get Started →
                </Link>
              </div>
            ) : heroCardCourse ? (
              (() => {
                const enrolled = isEnrolled(heroCardCourse.id);
                const completionRate = enrolled ? getCourseCompletionRate(heroCardCourse) : 0;
                const resumeChapter = enrolled ? getResumeChapter(heroCardCourse) : null;
                const categoryClass = getCategoryClass(heroCardCourse.category);

                return (
                  <div
                    className={`home-hero-card ${enrolled ? 'enrolled-hero-card ' + categoryClass : ''}`}
                    onClick={() => {
                      navigate(enrolled ? `/learn/${heroCardCourse.id}` : `/course/${heroCardCourse.id}`);
                    }}
                    id={enrolled ? "hero-resume-active-card" : "hero-resume-featured-card"}
                    style={{ position: 'relative' }}
                  >
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>
                    <div>
                      <span className="home-hero-card-tag" style={{ color: 'var(--text-light)' }}>
                        {enrolled ? "Active Path" : "Featured Path"}
                      </span>
                      <h3 className="home-hero-card-title">{heroCardCourse.title || 'Untitled Course'}</h3>
                      <p className="home-hero-card-desc">{heroCardCourse.description}</p>
                    </div>

                    {enrolled && resumeChapter && (
                      <div className="continue-card__resume-badge" style={{ margin: '12px 0 16px 0', width: 'fit-content' }}>
                        <span>Resume:</span>
                        <strong>{resumeChapter.title}</strong>
                      </div>
                    )}

                    {enrolled && (
                      <div className="continue-card__progress-wrap" style={{ marginBottom: '20px', background: 'none', border: 'none', padding: 0 }}>
                        <div className="continue-card__progress-info" style={{ marginBottom: '6px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Progress</span>
                          <span className="continue-card__progress-val" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent)' }}>{completionRate}%</span>
                        </div>
                        <div className="progress-track" style={{ height: '5px', background: 'rgba(20, 18, 16, 0.08)', borderRadius: '3px' }}>
                          <div className="progress-fill" style={{ width: `${completionRate}%`, background: 'var(--accent)', height: '100%', borderRadius: '3px' }}></div>
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
                      <Badge variant="blue">{heroCardCourse.category || 'General'}</Badge>
                      <Badge variant="default">{heroCardCourse.level || 'Intermediate'}</Badge>
                      <Badge variant="default">{(heroCardCourse.totalChapters || heroCardCourse.total_chapters || 0)} chapters</Badge>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '16px', marginTop: 'auto' }}>
                      <div>
                        <span style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-light)', display: 'block', marginBottom: '2px' }}>
                          Creator
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)' }}>
                          {heroCardCourse.creator_name || 'Unknown'}
                        </span>
                      </div>
                      <span className="home-hero-card-action">
                        {enrolled ? "Resume Learning →" : "Start Learning →"}
                      </span>
                    </div>
                  </div>
                );
              })()
            ) : null}
          </div>
        </div>
      )}
      {/* Dashboard Content Layout */}
      <div className="home-dashboard-layout">
        
        {/* Main Column */}
        <div className="home-dashboard-main">
          
          {/* 1. Telemetry & Gamification Widgets (Spacious wide layout immediately following the course section) */}
          <section className="home-dashboard-widgets-section">
            <div className="grid-intersection top-left"></div>
            <div className="grid-intersection top-right"></div>
            <div className="grid-intersection bottom-left"></div>
            <div className="grid-intersection bottom-right"></div>

            <div className="home-widgets-stats-grid">
              {/* Left: Premium Player Status Card */}
              {(() => {
                const lvlInfo = getLevelInfo(xpStats?.totalXp || 0);
                const dailyEarned = xpStats?.dailyEarned || 0;
                const dailyTarget = xpStats?.dailyTarget || 50;
                const dailyGoalPct = Math.min(100, Math.round((dailyEarned / dailyTarget) * 100));

                return (
                  <div className={`dash-card player-status-card card-league-${activeLeague.toLowerCase().replace(/\s+/g, '-')}`} id="dashboard-player-status-widget">
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>

                    {/* Background Texture */}
                    <div className="player-status__bg"></div>
                    <div className="league-sparkles"></div>

                    {/* Header */}
                    <div className="player-status__header">
                      <div className="player-status__identity">
                        <span className="player-status__level">Level {lvlInfo.level}</span>
                        <span className="player-status__divider-v"></span>
                        <span className="player-status__title">{lvlInfo.title}</span>
                      </div>
                      <div className="player-status__league" style={{ position: 'relative' }}>
                        <select
                          value={activeLeague}
                          onChange={(e) => setDemoLeagueOverride(e.target.value)}
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            opacity: 0,
                            cursor: 'pointer',
                            zIndex: 10
                          }}
                          title="Click to preview other leagues (Demo Mode)"
                        >
                          <option value="No League">No League</option>
                          <option value="Wood League">Wood League</option>
                          <option value="Bronze League">Bronze League</option>
                          <option value="Silver League">Silver League</option>
                          <option value="Gold League">Gold League</option>
                          <option value="Sapphire League">Sapphire League</option>
                          <option value="Ruby League">Ruby League</option>
                          <option value="Legends League">Legends League</option>
                        </select>
                        <span className={`player-status__league-label league-${activeLeague.toLowerCase().replace(/\s+/g, '-')}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          {activeLeague} <span style={{ fontSize: '8px', opacity: 0.8 }}>▾</span>
                        </span>
                      </div>
                    </div>

                    {/* Level Progress */}
                    <div className="player-status__level-bar">
                      <div className="player-status__track">
                        <div 
                          className="player-status__fill" 
                          style={{ width: `${lvlInfo.progressPercentage}%` }}
                        />
                      </div>
                      <span className="player-status__level-meta">
                        {lvlInfo.xpProgressInLevel} <span className="player-status__meta-dim">/ {lvlInfo.xpNeededForNextLevel} XP</span>
                      </span>
                    </div>

                    {/* Stats Grid */}
                    <div className="player-status__stats">
                      {/* Streak */}
                      <div className="player-status__stat">
                        <div className="player-status__stat-content">
                          <span className="player-status__stat-value">{xpStats?.streakCount || 0}</span>
                          <span className="player-status__stat-label">Day Streak</span>
                        </div>
                        <div className="player-status__stat-accent player-status__stat-accent--streak"></div>
                      </div>

                      {/* Daily Goal */}
                      <div className="player-status__stat player-status__stat--goal">
                        <div className="player-status__stat-content">
                          <div className="player-status__goal-row">
                            <span className="player-status__stat-value">{dailyEarned}<span className="player-status__stat-dim">/{dailyTarget}</span></span>
                            <span className="player-status__stat-pct">{dailyGoalPct}%</span>
                          </div>
                          <div className="player-status__goal-bar">
                            <div 
                              className="player-status__goal-fill" 
                              style={{ width: `${dailyGoalPct}%` }}
                            />
                          </div>
                          <span className="player-status__stat-label">Daily XP</span>
                        </div>
                        <div className="player-status__stat-accent player-status__stat-accent--goal"></div>
                      </div>

                      {/* Boost */}
                      <div className={`player-status__stat ${boostSecondsLeft > 0 ? 'player-status__stat--active' : ''}`}>
                        <div className="player-status__stat-content">
                          <span className="player-status__stat-value">{boostSecondsLeft > 0 ? '2×' : '—'}</span>
                          <span className="player-status__stat-label">{boostSecondsLeft > 0 ? formatTime(boostSecondsLeft) : 'Boost'}</span>
                        </div>
                        <div className={`player-status__stat-accent ${boostSecondsLeft > 0 ? 'player-status__stat-accent--active' : ''}`}></div>
                      </div>
                    </div>

                    {/* Weekly Activity */}
                    <div className="player-status__week">
                      {weeklyEmbers.map((day, idx) => (
                        <div key={idx} className="player-status__day">
                          <div className={`player-status__day-mark ${day.completed ? 'completed' : ''} ${day.isToday ? 'today' : ''}`}>
                            {day.completed && (
                              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                              </svg>
                            )}
                          </div>
                          <span className="player-status__day-label">{day.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Right: Compact Leaderboard */}
              <div className={`dash-card leaderboard-card card-league-${activeLeague.toLowerCase().replace(/\s+/g, '-')}`} id="dashboard-leaderboard-widget">
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div className="league-sparkles"></div>

                {activeLeague === 'No League' && (
                  <div className="leaderboard-lock-overlay" style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255, 255, 255, 0.45)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '28px',
                    textAlign: 'center',
                    zIndex: 15,
                    borderRadius: '3px'
                  }}>
                    <div style={{ fontSize: '36px', marginBottom: '14px' }}>🔒</div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0', color: 'var(--text)' }}>
                      Weekly Race Locked
                    </h3>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 20px 0', maxWidth: '240px', lineHeight: 1.45 }}>
                      Practice for at least 3 days and earn 1000 XP to qualify for the Wood League and unlock the weekly race!
                    </p>
                    
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '240px' }}>
                      {/* XP Progress */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '4px', color: 'var(--text)' }}>
                          <span>XP Qualification</span>
                          <span style={{ color: 'var(--accent)' }}>{xpStats?.totalXp || 0} / 1000 XP</span>
                        </div>
                        <div style={{ height: '5px', background: 'rgba(20,18,16,0.08)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', background: 'var(--accent)', width: `${Math.min(100, Math.round(((xpStats?.totalXp || 0) / 1000) * 100))}%`, borderRadius: '2px' }}></div>
                        </div>
                      </div>
                      
                      {/* Practice Days Progress */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '4px', color: 'var(--text)' }}>
                          <span>Practice Days</span>
                          <span style={{ color: 'var(--success)' }}>{xpStats?.activeDates ? xpStats.activeDates.length : 0} / 3 Days</span>
                        </div>
                        <div style={{ height: '5px', background: 'rgba(20,18,16,0.08)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', background: 'var(--success)', width: `${Math.min(100, Math.round(((xpStats?.activeDates ? xpStats.activeDates.length : 0) / 3) * 100))}%`, borderRadius: '2px' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="leaderboard__header">
                  <span className="leaderboard__title">Weekly Race</span>
                  <span className={`leaderboard__league league-${activeLeague.toLowerCase().replace(/\s+/g, '-')}`}>
                    {activeLeague}
                  </span>
                </div>

                <div className="leaderboard__list">
                  {leaderboardData.map((competitor, idx) => {
                    const rank = idx + 1;
                    const isPromo = rank <= 3;
                    const isDemo = rank >= 8;
                    const zoneClass = isPromo ? 'promo-zone' : isDemo ? 'demo-zone' : 'safe-zone';

                    return (
                      <div 
                        key={idx} 
                        className={`leaderboard__row ${competitor.isUser ? 'is-user' : ''} ${zoneClass}`}
                      >
                        <span className="leaderboard__rank">{rank}</span>
                        <span className={`leaderboard__avatar ${competitor.isUser ? 'is-user' : ''}`}>
                          {getInitials(competitor.name)}
                        </span>
                        <span className="leaderboard__name">
                          {competitor.name}
                          {competitor.isUser && <span className="leaderboard__you">YOU</span>}
                        </span>
                        <span className="leaderboard__xp">{competitor.xp} XP</span>
                      </div>
                    );
                  })}
                </div>

                {/* Leaderboard Rules Footer */}
                <div className="leaderboard__footer" style={{ padding: '12px 16px', borderTop: '1px solid rgba(20, 18, 16, 0.05)', display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)' }}></span>
                    Promote (Top 3)
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-light)' }}></span>
                    Safe (4-7)
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--error)' }}></span>
                    Demote (Bottom 3)
                  </span>
                </div>
              </div>
            </div>

          </section>

          {/* 3. Modular Widgets + Daily Goals Row */}
          <div className="spark-goals-row">
            {/* Left: Hyper-Modular Widget Carousel */}
            {(() => {
              const currentWidget = activeWidgets[widgetIndex % activeWidgets.length] || activeWidgets[0];
              if (!currentWidget) return null;

              return (
                <div className={`modular-widget-card widget-type-${currentWidget.type}`} key={currentWidget.id}>
                  {/* Subtle Grid Backdrop */}
                  <div className="modular-widget__grid-overlay"></div>
                  
                  {/* Decorative Glows */}
                  <div className="modular-widget__glow modular-widget__glow--1"></div>
                  <div className="modular-widget__glow modular-widget__glow--2"></div>

                  <div className="modular-widget__header">
                    <div className="modular-widget__title-group">
                      <span className="modular-widget__subtitle">{currentWidget.subtitle}</span>
                      <span className="modular-widget__title-label">{currentWidget.title}</span>
                    </div>
                    
                    {/* Carousel Navigation Pager */}
                    {activeWidgets.length > 1 && (
                      <div className="modular-widget__pager">
                        <button 
                          className="modular-widget__pager-btn"
                          onClick={() => setWidgetIndex(prev => (prev - 1 + activeWidgets.length) % activeWidgets.length)}
                          title="Previous Widget"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m15 18-6-6 6-6"/>
                          </svg>
                        </button>
                        
                        <div className="modular-widget__dots">
                          {activeWidgets.map((_, idx) => (
                            <span 
                              key={idx} 
                              className={`modular-widget__dot ${idx === (widgetIndex % activeWidgets.length) ? 'active' : ''}`}
                              onClick={() => setWidgetIndex(idx)}
                            />
                          ))}
                        </div>

                        <button 
                          className="modular-widget__pager-btn"
                          onClick={() => setWidgetIndex(prev => (prev + 1) % activeWidgets.length)}
                          title="Next Widget"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m9 18 6-6-6-6"/>
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="modular-widget__content">
                    {/* TYPE 1: RESUME STUDY CHAPTER */}
                    {currentWidget.type === 'resume' && (
                      <div className="widget-layout-resume">
                        <div className="widget-resume__course-meta">
                          <span className="widget-resume__course-title">{currentWidget.courseName}</span>
                          <span className="widget-resume__percent">{currentWidget.progress}% complete</span>
                        </div>
                        
                        {currentWidget.isComplete ? (
                          <div className="widget-resume__celebration">
                            <div className="widget-resume__celeb-icon">🎉</div>
                            <h4 className="widget-resume__celeb-text">You have completed this path!</h4>
                            <p className="widget-resume__celeb-sub">Enroll in a new discipline to continue your streak.</p>
                            <Link to="/explore" className="widget-resume__cta-btn">Browse New Courses</Link>
                          </div>
                        ) : (
                          <>
                            <div className="widget-resume__subchapter-slot" onClick={() => navigate(`/learn/${currentWidget.courseId}`)}>
                              <div className="widget-resume__slot-icon">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/>
                                  <path d="M6.5 2H20v20H6.5"/>
                                </svg>
                              </div>
                              <div className="widget-resume__slot-text">
                                <span className="widget-resume__slot-label">UP NEXT</span>
                                <h4 className="widget-resume__slot-title">{currentWidget.chapterName}</h4>
                              </div>
                              <div className="widget-resume__play-badge">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M8 5v14l11-7z"/>
                                </svg>
                                <span>+{currentWidget.xpReward} XP</span>
                              </div>
                            </div>
                            
                            <div className="widget-resume__progress-bar">
                              <div className="widget-resume__bar-track">
                                <div className="widget-resume__bar-fill" style={{ width: `${currentWidget.progress}%` }} />
                              </div>
                            </div>
                            
                            <button className="widget-resume__action" onClick={() => navigate(`/learn/${currentWidget.courseId}`)}>
                              Resume Workspace & Chapter →
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {/* TYPE 2: NEW COURSE PROMOTION */}
                    {currentWidget.type === 'promo' && (
                      <div className="widget-layout-promo">
                        <div className="widget-promo__meta">
                          <span className="widget-promo__badge">New Release</span>
                          <span className="widget-promo__category">{currentWidget.category}</span>
                        </div>
                        <h3 className="widget-promo__title">{currentWidget.courseName}</h3>
                        <p className="widget-promo__desc">{currentWidget.description}</p>
                        
                        <div className="widget-promo__footer">
                          <span className="widget-promo__level-tag">{currentWidget.level}</span>
                          <button 
                            className="widget-promo__enroll-btn"
                            onClick={() => navigate(`/course/${currentWidget.courseId}`)}
                          >
                            Explore Path →
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TYPE 3: LIVE PLATFORM EVENT */}
                    {currentWidget.type === 'event' && (
                      <div className="widget-layout-event">
                        <div className="widget-event__badge">Live Event</div>
                        <h3 className="widget-event__title">{currentWidget.eventName}</h3>
                        <p className="widget-event__desc">{currentWidget.description}</p>
                        
                        {currentWidget.targetUrl.startsWith('#') ? (
                          <a href={currentWidget.targetUrl} className="widget-event__action-btn">
                            {currentWidget.actionLabel} ⚡
                          </a>
                        ) : (
                          <button 
                            className="widget-event__action-btn"
                            onClick={() => navigate(currentWidget.targetUrl)}
                          >
                            {currentWidget.actionLabel} ⚡
                          </button>
                        )}
                      </div>
                    )}

                    {/* TYPE 4: DAILY SPARK (QUOTE) */}
                    {currentWidget.type === 'spark' && (
                      <div className="widget-layout-spark">
                        <blockquote className="spark-compact__quote">
                          <span className="spark-compact__quote-mark">"</span>
                          {currentWidget.quoteText}
                        </blockquote>

                        <div className="spark-compact__footer-row">
                          <span className="spark-compact__author">— {currentWidget.quoteAuthor}</span>
                          <button 
                            className="spark-compact__cycle-inline-btn"
                            onClick={() => setSparkIndex((prev) => (prev + 1) % SPARKS.length)}
                            title="Cycle Spark"
                          >
                            Cycle Spark ✦
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Right: Daily Goals Card */}
            <div className="daily-goals-card">
              <div className="daily-goals__glow daily-goals__glow--1"></div>
              <div className="daily-goals__glow daily-goals__glow--2"></div>

              <div className="daily-goals__content">
                <div className="daily-goals__header">
                  <span className="daily-goals__label">Daily Quests</span>
                  
                  {/* Circular progress SVG meter */}
                  <div className="daily-goals__circular-container">
                    <svg width="32" height="32" viewBox="0 0 36 36" className="daily-goals__svg-progress">
                      <circle className="daily-goals__svg-bg" cx="18" cy="18" r="16" fill="none" stroke="rgba(20, 18, 16, 0.05)" strokeWidth="3" />
                      <circle 
                        className="daily-goals__svg-fill" 
                        cx="18" cy="18" r="16" fill="none" stroke="var(--success)" strokeWidth="3"
                        strokeDasharray="100.5"
                        strokeDashoffset={100.5 - (100.5 * goalsCompleted) / 3}
                        transform="rotate(-90 18 18)"
                      />
                    </svg>
                    <span className="daily-goals__progress-fraction">{goalsCompleted}/3</span>
                  </div>
                </div>

                <div className="daily-goals__list">
                  {dailyGoals.map((goal, idx) => (
                    <div key={idx} className={`daily-goals__item ${goal.completed ? 'completed' : ''}`}>
                      {/* Quest Type Icon */}
                      <div className="daily-goals__quest-icon-wrapper">
                        {goal.type === 'subchapter' && (
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/>
                            <path d="M6.5 2H20v20H6.5"/>
                          </svg>
                        )}
                        {goal.type === 'xp' && (
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 3h12l4 6-10 12L2 9z"/>
                          </svg>
                        )}
                        {goal.type === 'streak' && (
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3z"/>
                          </svg>
                        )}
                      </div>

                      <span className="daily-goals__text">{goal.label}</span>

                      {/* Right-aligned detail & Check mark */}
                      <div className="daily-goals__item-end">
                        <span className="daily-goals__item-detail">{goal.detail}</span>
                        <div className={`daily-goals__check ${goal.completed ? 'checked' : ''}`}>
                          {goal.completed && (
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="daily-goals__footer">
                  <div className="daily-goals__bar">
                    <div 
                      className="daily-goals__bar-fill" 
                      style={{ width: `${(goalsCompleted / 3) * 100}%` }}
                    />
                  </div>
                  <span className="daily-goals__hint">
                    {goalsCompleted === 3 ? 'ALL QUESTS COMPLETED!' : `${3 - goalsCompleted} QUESTS REMAINING`}
                  </span>
                </div>

                {/* Reward Incentive Claim Hook */}
                <div className={`daily-goals__reward-container ${goalsCompleted === 3 ? 'unlocked' : ''}`}>
                  <div className="daily-goals__reward-header">
                    <span className="daily-goals__reward-title">
                      {goalsCompleted === 3 ? '⚡ Incentive Vault Unlocked' : '🎁 Completion Reward'}
                    </span>
                  </div>
                  {goalsCompleted < 3 ? (
                    <div className="daily-goals__reward-locked">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '6px', color: 'var(--text-light)' }}>
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Complete all quests to claim <strong>15 Min 2x XP Boost</strong>!
                      </span>
                    </div>
                  ) : boostSecondsLeft > 0 ? (
                    <div className="daily-goals__reward-active-banner">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" />
                      </svg>
                      <span>2x Boost Active: {formatTime(boostSecondsLeft)}</span>
                    </div>
                  ) : (
                    <button 
                      className="daily-goals__reward-btn"
                      onClick={() => startDoubleXpBoost(15)}
                    >
                      Claim 2x XP Boost ⚡
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Explore by Discipline (Category Grid) */}
          <div className="home-section" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="home-section-header">
              <div className="home-section-title-group">
                <span className="home-section-label">Browse catalog</span>
                <h2 className="home-section-title">Explore by discipline</h2>
              </div>
              <Link to="/explore" className="home-section-link">All Categories →</Link>
            </div>
            <div className="category-grid">
              {categories.map(cat => (
                <div 
                  key={cat.name} 
                  className="category-card" 
                  onClick={() => navigate(`/explore?category=${encodeURIComponent(cat.name)}`)}
                  style={{ '--cat-gradient-color': cat.color }}
                >
                  <div className="category-card-bg"></div>
                  <div className="category-card-icon-container" style={{ position: 'absolute', top: '24px', right: '24px', opacity: 0.8, pointerEvents: 'none' }}>
                    {getCategoryIcon(cat.name)}
                  </div>
                  <div>
                    <h3 className="category-card-title">{cat.name}</h3>
                    <p className="category-card-desc">{cat.desc}</p>
                  </div>
                  <div className="category-card-meta">
                    <span>{cat.count} course{cat.count !== 1 ? 's' : ''}</span>
                    <span>→</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Spotlight Creators Section */}
          {uniqueCreators.length > 0 && (
            <div className="home-section" style={{ position: 'relative', maxWidth: 'none' }}>
              <div className="grid-intersection top-left"></div>
              <div className="grid-intersection top-right"></div>
              <div className="grid-intersection bottom-left"></div>
              <div className="grid-intersection bottom-right"></div>

              <div className="creators__glow creators__glow--1"></div>
              <div className="creators__glow creators__glow--2"></div>

              <div className="home-section-header">
                <div className="home-section-title-group">
                  <span className="home-section-label">Our community</span>
                  <h2 className="home-section-title">Spotlight creators</h2>
                </div>
                <Link to="/explore" className="home-section-link">All Creators →</Link>
              </div>

              <div className="creators-grid">
                {uniqueCreators.slice(0, 4).map(c => (
                  <div
                    className="creator-card"
                    key={c.id}
                    style={{
                      '--creator-accent': getCategoryColor(c.mainCategory),
                      '--creator-accent-rgb': getCategoryColorRGB(c.mainCategory)
                    }}
                    onClick={() => navigate(`/explore?q=${encodeURIComponent(c.name)}`)}
                  >
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>

                    <div className="creator-card__glow"></div>

                    <div className="creator-card__content">
                      <div className="creator-card__avatar">
                        {c.initials}
                      </div>

                      <h4 className="creator-card__name">{c.name}</h4>
                      <span className="creator-card__specialty">{c.mainCategory} Specialist</span>

                      <div className="creator-card__stats">
                        <div className="creator-card__stat">
                          <span className="creator-card__stat-value">{c.courseCount}</span>
                          <span className="creator-card__stat-label">course{c.courseCount !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="creator-card__stat-divider"></div>
                        <div className="creator-card__stat">
                          <span className="creator-card__stat-value">{c.learnersCount}</span>
                          <span className="creator-card__stat-label">learner{c.learnersCount !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
