/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../hooks/useAuth';

const ProgressContext = createContext(null);

// ── Date and Week Helpers (Local Time) ───────────────────────────────────────
const getLocalDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getYesterdayDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWeekIdentifier = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${weekNo}`;
};

// ── Competitor Simulation Data ────────────────────────────────────────────────
const COMPETITOR_NAMES = ['Alex', 'Sophia', 'Liam', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Ava', 'Lucas'];
const COMPETITOR_AVATARS = ['👩‍🎓', '👨‍💻', '🧑‍🚀', '👩‍🎨', '👨‍🔬', '👩‍🚒', '👨‍✈️', '👩‍🎤', '👨‍🌾'];


// ── RPG Level & Title Helper ──────────────────────────────────────────────────
export function getLevelInfo(totalXp) {
  const level = Math.floor(Math.sqrt(totalXp / 50)) + 1;
  const currentLevelXpStart = 50 * Math.pow(level - 1, 2);
  const nextLevelXpStart = 50 * Math.pow(level, 2);
  const xpProgressInLevel = totalXp - currentLevelXpStart;
  const xpNeededForNextLevel = nextLevelXpStart - currentLevelXpStart;
  
  let title = 'Novice Scholar';
  if (level >= 3 && level <= 5) title = 'Apprentice Thinker';
  else if (level >= 6 && level <= 9) title = 'Intellectual Voyager';
  else if (level >= 10 && level <= 14) title = 'Knowledge Sage';
  else if (level >= 15 && level <= 20) title = 'Master Philosopher';
  else if (level >= 21) title = 'Transcendent Mind';

  return {
    level,
    title,
    currentLevelXpStart,
    nextLevelXpStart,
    xpProgressInLevel,
    xpNeededForNextLevel,
    progressPercentage: Math.min(100, Math.max(0, Math.round((xpProgressInLevel / xpNeededForNextLevel) * 100)))
  };
}

export function getLeagueName(totalXp, activeDates = [], streakCount = 0) {
  const practiceDays = activeDates ? activeDates.length : 0;
  if (totalXp < 1000 || practiceDays < 3) {
    return 'No League';
  }
  const lvl = Math.floor(Math.sqrt(totalXp / 50)) + 1;
  if (lvl <= 5) return 'Wood League';
  if (lvl >= 6 && lvl <= 10) return 'Bronze League';
  if (lvl >= 11 && lvl <= 15) return 'Silver League';
  if (lvl >= 16 && lvl <= 20) return 'Gold League';
  if (lvl >= 21 && lvl <= 25) return 'Sapphire League';
  if (lvl >= 26 && lvl <= 30) return 'Ruby League';
  
  if (totalXp >= 50000 && streakCount >= 30) {
    return 'Legends League';
  }
  return 'Ruby League';
}

export function ProgressProvider({ children }) {
  const { user } = useAuth();
  
  // progress shape: {
  //   [courseId]: {
  //     completed:     string[],
  //     bookmarked:    string[],
  //     chapter_scores: { [chapterId]: { score, maxScore, reportedAt } },
  //     chapter_stars:  { [chapterId]: 1|2|3 },
  //     chapter_xp:     { [chapterId]: { earned, max, reportedAt } },
  //   }
  // }
  const [progress, setProgress] = useState({});
  const [prevUser, setPrevUser] = useState(user);

  // Gamified User XP stats state
  const [xpStats, setXpStats] = useState({
    totalXp: 0,
    dailyTarget: 50,
    dailyEarned: 0,
    lastActiveDate: null,
    streakCount: 0,
    boostExpiresAt: null,
    competitors: [],
    leagueName: 'Bronze League',
    weeklyXp: 0,
    lastActiveWeek: null
  });

  // Refs to access latest values without triggering effect re-runs
  const progressRef = useRef(progress);
  const userRef = useRef(user);
  const xpStatsRef = useRef(xpStats);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    xpStatsRef.current = xpStats;
  }, [xpStats]);

  useEffect(() => {
    if (user?.uid !== prevUser?.uid) {
      const timer = setTimeout(() => {
        setPrevUser(user);
        if (!user) {
          setProgress({});
        }
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [user, prevUser]);

  // ── Load all progress rows for this user ────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    async function fetchProgress() {
      // Helper to build the progress map from rows
      const buildMap = (rows, hasLastActive) => {
        const map = {};
        for (const row of rows || []) {
          map[row.course_id] = {
            completed:              row.completed              || [],
            bookmarked:             row.bookmarked             || [],
            chapter_scores:         row.chapter_scores         || {},
            chapter_stars:          row.chapter_stars          || {},
            chapter_xp:             row.chapter_xp             || {},
            last_active_chapter_id: hasLastActive ? (row.last_active_chapter_id || null) : null,
            last_updated:           row.last_updated,
          };
        }
        return map;
      };

      // First try with last_active_chapter_id
      const { data, error } = await supabase
        .from('user_progress')
        .select('course_id, completed, bookmarked, chapter_scores, chapter_stars, chapter_xp, last_active_chapter_id, last_updated')
        .eq('user_id', user.uid);

      if (!error) {
        setProgress(buildMap(data, true));
        return;
      }

      // If the column doesn't exist yet, retry without it
      const isColumnMissing = error.code === 'PGRST204' ||
        (error.message && (error.message.includes('last_active_chapter_id') || error.message.includes('column')));

      if (isColumnMissing) {
        console.warn('last_active_chapter_id column not found — retrying without it.');
        const { data: data2, error: error2 } = await supabase
          .from('user_progress')
          .select('course_id, completed, bookmarked, chapter_scores, chapter_stars, chapter_xp, last_updated')
          .eq('user_id', user.uid);

        if (error2) {
          console.error('Error loading progress (fallback):', error2);
          setProgress({});
          return;
        }
        setProgress(buildMap(data2, false));
        return;
      }

      console.error('Error loading progress:', error);
      setProgress({});
    }

    fetchProgress();
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Persistence for XP Stats ────────────────────────────────────────────────
  const persistXpStats = useCallback(async (userId, stats) => {
    if (!userId) return;
    
    // Save to localStorage as a fallback
    localStorage.setItem(`strata_xp_stats_${userId}`, JSON.stringify(stats));

    // Try to update Supabase profiles table
    const { error } = await supabase
      .from('profiles')
      .update({ xp_stats: stats })
      .eq('id', userId);

    if (error) {
      console.warn('Could not persist xp_stats to Supabase. Fallback to localStorage active.', error);
    }
  }, []);

  // ── Load and Sync XP Stats ─────────────────────────────────────────────────
  // NOTE: We intentionally do NOT depend on `progress` here. The old code
  // depended on [user, progress, persistXpStats] which caused this effect to
  // re-fire on every single setProgress call. That created a cascade:
  //   optimistic completed update → progress changes → xpStats refetches →
  //   more state changes → more re-renders → race-condition window widens.
  // We read progress via progressRef to bootstrap totalXp without triggering.
  useEffect(() => {
    if (!user) return;

    async function fetchXpStats() {
      // 1. Fetch profiles entry from Supabase
      const { data, error } = await supabase
        .from('profiles')
        .select('xp_stats')
        .eq('id', user.uid)
        .single();

      let dbStats = null;
      if (!error && data?.xp_stats) {
        dbStats = data.xp_stats;
      }

      // 2. Fetch from localStorage fallback
      let localStats = null;
      try {
        const stored = localStorage.getItem(`strata_xp_stats_${user.uid}`);
        if (stored) localStats = JSON.parse(stored);
      } catch (e) {
        console.error('Error reading localStorage for xp_stats:', e);
      }

      // Merge and choose database prioritized, falling back to local storage
      const mergedStats = dbStats || localStats || {};

      const today = getLocalDateString();
      const yesterday = getYesterdayDateString();
      const currentWeek = getWeekIdentifier();

      let stats = {
        totalXp: 0,
        dailyTarget: 50,
        dailyEarned: 0,
        lastActiveDate: null,
        streakCount: 0,
        boostExpiresAt: null,
        competitors: [],
        leagueName: 'No League',
        weeklyXp: 0,
        lastActiveWeek: null,
        activeDates: [],
        ...mergedStats
      };

      if (!Array.isArray(stats.activeDates)) {
        stats.activeDates = stats.lastActiveDate ? [stats.lastActiveDate] : [];
      }
      if (stats.lastActiveDate && !stats.activeDates.includes(stats.lastActiveDate)) {
        stats.activeDates.push(stats.lastActiveDate);
      }

      // Bootstrap totalXp if it evaluates to 0 — read from ref, not state dep
      if (!stats.totalXp) {
        let total = 0;
        for (const courseData of Object.values(progressRef.current)) {
          for (const xpEntry of Object.values(courseData.chapter_xp || {})) {
            total += xpEntry?.earned || 0;
          }
        }
        stats.totalXp = total;
      }

      // Handle daily streak & daily reset
      if (stats.lastActiveDate !== today) {
        if (stats.lastActiveDate !== yesterday) {
          // User missed a day: reset streak
          stats.streakCount = 0;
          
          // Auto-demote from Legends League on streak loss by more than one day
          if (stats.leagueName === 'Legends League') {
            stats.leagueName = 'Ruby League';
            stats.lastLeagueChangeReason = 'auto-demoted (daily streak reset to 0)';
          }
        }
        stats.dailyEarned = 0;
      }

      // Handle weekly leaderboard reset
      if (stats.lastActiveWeek && stats.lastActiveWeek !== currentWeek) {
        // Calculate user's final standing before reset
        const finalLeaderboard = [
          { name: 'You', xp: stats.weeklyXp || 0, isUser: true },
          ...(stats.competitors || [])
        ].sort((a, b) => b.xp - a.xp);
        
        const userRank = finalLeaderboard.findIndex(r => r.isUser) + 1;
        
        // Promotion / Demotion Rules
        const LEAGUE_ORDER = [
          'No League',
          'Wood League',
          'Bronze League',
          'Silver League',
          'Gold League',
          'Sapphire League',
          'Ruby League',
          'Legends League'
        ];
        const currentLeagueIdx = LEAGUE_ORDER.indexOf(stats.leagueName || 'No League');
        
        if (currentLeagueIdx !== -1) {
          if (stats.leagueName === 'Legends League') {
            // Legends League weekly maintenance rule
            if ((stats.weeklyXp || 0) < 2500) {
              stats.leagueName = 'Ruby League';
              stats.lastLeagueChangeReason = `demoted (earned ${stats.weeklyXp || 0} XP, less than 2,500 required)`;
            } else if (userRank >= 8) {
              // Regular demotion zone still applies
              stats.leagueName = 'Ruby League';
              stats.lastLeagueChangeReason = `demoted (Rank #${userRank})`;
            }
          } else if (stats.leagueName !== 'No League') {
            if (userRank <= 3 && currentLeagueIdx < LEAGUE_ORDER.length - 1) {
              const isPromotingToLegends = (currentLeagueIdx === 6); // Ruby to Legends
              if (isPromotingToLegends) {
                if (stats.totalXp >= 50000 && stats.streakCount >= 30) {
                  stats.leagueName = 'Legends League';
                  stats.lastLeagueChangeReason = `promoted (Rank #${userRank})`;
                } else {
                  stats.lastLeagueChangeReason = `held rank (need 50,000 XP & 30-day streak to enter Legends League)`;
                }
              } else {
                // Promote to next tier
                stats.leagueName = LEAGUE_ORDER[currentLeagueIdx + 1];
                stats.lastLeagueChangeReason = `promoted (Rank #${userRank})`;
              }
            } else if (userRank >= 8 && currentLeagueIdx > 1) {
              // Demote to previous tier
              stats.leagueName = LEAGUE_ORDER[currentLeagueIdx - 1];
              stats.lastLeagueChangeReason = `demoted (Rank #${userRank})`;
            }
          }
        }
        
        stats.weeklyXp = 0;
        stats.lastActiveWeek = currentWeek;
      } else if (!stats.lastActiveWeek) {
        // Initialize active week
        stats.lastActiveWeek = currentWeek;
      }

      // Check No League -> Wood League promotion
      const practiceDays = stats.activeDates ? stats.activeDates.length : 0;
      if (!stats.leagueName || stats.leagueName === 'No League') {
        if (stats.totalXp >= 1000 && practiceDays >= 3) {
          stats.leagueName = 'Wood League';
          stats.lastLeagueChangeReason = 'qualified for Wood League';
        } else {
          stats.leagueName = 'No League';
        }
      }

      // Fetch other real active profiles to build a database-driven leaderboard
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, xp_stats');
      
      const realUsers = (profilesData || [])
        .map(p => {
          const pStats = p.xp_stats || {};
          const isActiveThisWeek = pStats.lastActiveWeek === currentWeek;
          
          // Resolve competitor's league using same function or DB value
          let compLeague = pStats.leagueName;
          if (!compLeague) {
            compLeague = getLeagueName(pStats.totalXp || 0, pStats.activeDates || []);
          }
          
          return {
            name: p.display_name || 'Learner',
            xp: isActiveThisWeek ? (pStats.weeklyXp || 0) : 0,
            isUser: p.id === user.uid,
            id: p.id,
            league: compLeague
          };
        });

      // Filter users that are in the user's league (league-wise weekly race)
      const leagueUsers = realUsers.filter(u => {
        const compLeague = u.league || 'No League';
        return compLeague === stats.leagueName;
      });

      // Sort by XP
      leagueUsers.sort((a, b) => b.xp - a.xp);

      // Pad if we have fewer than 10 users in this league
      if (leagueUsers.length < 10) {
        const needed = 10 - leagueUsers.length;
        const simulated = COMPETITOR_NAMES.slice(0, needed).map((name, i) => {
          // Adjust competitor weekly XP scale based on league difficulty
          const leagueBase = stats.leagueName === 'Legends League' ? 250 :
                             stats.leagueName === 'Ruby League' ? 200 :
                             stats.leagueName === 'Sapphire League' ? 150 :
                             stats.leagueName === 'Gold League' ? 100 :
                             stats.leagueName === 'Silver League' ? 70 :
                             stats.leagueName === 'Bronze League' ? 40 :
                             stats.leagueName === 'Wood League' ? 20 : 0;

          const baseWeeklyXp = Math.max(10, leagueBase + (needed - i) * 15 + (Math.floor(Math.random() * 40) - 20));
          return {
            name,
            xp: baseWeeklyXp,
            avatar: COMPETITOR_AVATARS[i % COMPETITOR_AVATARS.length],
            isSimulated: true,
            league: stats.leagueName
          };
        });
        leagueUsers.push(...simulated);
      }
      leagueUsers.sort((a, b) => b.xp - a.xp);

      stats.competitors = leagueUsers.filter(r => !r.isUser);
      stats.weeklyXp = leagueUsers.find(r => r.isUser)?.xp || stats.weeklyXp;

      setXpStats(stats);
      persistXpStats(user.uid, stats);
    }

    fetchXpStats();
  }, [user?.uid, persistXpStats]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const getCourseProgress = useCallback((courseId) => {
    return progress[courseId] || {
      completed: [],
      bookmarked: [],
      chapter_scores: {},
      chapter_stars: {},
      chapter_xp: {},
      last_active_chapter_id: null,
    };
  }, [progress]);

  const isChapterCompleted = useCallback((courseId, chapterId) => {
    return getCourseProgress(courseId).completed.includes(chapterId);
  }, [getCourseProgress]);

  const isChapterBookmarked = useCallback((courseId, chapterId) => {
    return getCourseProgress(courseId).bookmarked.includes(chapterId);
  }, [getCourseProgress]);

  // ── Star rating getter ───────────────────────────────────────────────────────
  const getChapterStars = useCallback((courseId, chapterId) => {
    return getCourseProgress(courseId).chapter_stars?.[chapterId] || 0;
  }, [getCourseProgress]);

  // ── Score getter ─────────────────────────────────────────────────────────────
  const getChapterScore = useCallback((courseId, chapterId) => {
    return getCourseProgress(courseId).chapter_scores?.[chapterId] || null;
  }, [getCourseProgress]);

  // ── XP getters ───────────────────────────────────────────────────────────────
  const getChapterXp = useCallback((courseId, chapterId) => {
    return getCourseProgress(courseId).chapter_xp?.[chapterId] || null;
  }, [getCourseProgress]);

  const getCourseXp = useCallback((courseId, course = null) => {
    const xpMap = getCourseProgress(courseId).chapter_xp || {};
    const earned = Object.values(xpMap).reduce((sum, v) => sum + (v?.earned || 0), 0);
    
    let max = 0;
    if (course && course.curriculum) {
      for (const mod of course.curriculum) {
        for (const item of (mod.items || [])) {
          if (item.subItems && item.subItems.length > 0) {
            for (const sub of item.subItems) {
              max += (sub.maxXp !== undefined ? sub.maxXp : 100);
            }
          } else {
            max += (item.maxXp !== undefined ? item.maxXp : 100);
          }
        }
      }
    } else {
      max = Object.values(xpMap).reduce((sum, v) => sum + (v?.max || 0), 0);
    }
    return { earned, max };
  }, [getCourseProgress]);

  const getTotalXp = useCallback(() => {
    return xpStats.totalXp;
  }, [xpStats]);

  // ── Persist a partial progress update to Supabase ──────────────────────────
  // IMPORTANT: We use .update() (not .upsert()) so only the specified columns
  // are touched. Supabase .upsert() replaces the ENTIRE row, which would wipe
  // columns not in the payload (e.g. completed, bookmarked) back to DB defaults.
  const persistProgress = useCallback(async (courseId, fieldsToUpdate) => {
    const user = userRef.current;
    if (!user) return;
    const nowStr = new Date().toISOString();

    // Ensure local progress state is updated with the fields and last_updated timestamp
    setProgress(prev => {
      const current = prev[courseId] || {
        completed: [],
        bookmarked: [],
        chapter_scores: {},
        chapter_stars: {},
        chapter_xp: {},
        last_active_chapter_id: null,
      };
      return {
        ...prev,
        [courseId]: {
          ...current,
          ...fieldsToUpdate,
          last_updated: nowStr
        }
      };
    });

    // Strip out last_active_chapter_id if column might not exist, to avoid errors
    const cleanFields = { ...fieldsToUpdate };

    const updatePayload = { ...cleanFields, last_updated: nowStr };

    // First try .update() — this only changes the specified columns
    const { error, count } = await supabase
      .from('user_progress')
      .update(updatePayload, { count: 'exact' })
      .eq('user_id', user.uid)
      .eq('course_id', courseId);

    if (error) {
      // If the column doesn't exist, retry without it
      const isColumnMissing = error.code === 'PGRST204' ||
        (error.message && (error.message.includes('last_active_chapter_id') || error.message.includes('column')));

      if (isColumnMissing && cleanFields.last_active_chapter_id !== undefined) {
        console.warn('last_active_chapter_id column not found in database. Retrying without it.');
        const { last_active_chapter_id, ...fallbackFields } = cleanFields; // eslint-disable-line no-unused-vars
        const { error: fallbackErr } = await supabase
          .from('user_progress')
          .update({ ...fallbackFields, last_updated: nowStr })
          .eq('user_id', user.uid)
          .eq('course_id', courseId);
        if (fallbackErr) console.error('Error saving progress (fallback):', fallbackErr);
      } else {
        console.error('Error saving progress:', error);
      }
      return;
    }

    // If update matched 0 rows, the row doesn't exist yet — insert it
    if (count === 0) {
      const { error: insertErr } = await supabase
        .from('user_progress')
        .insert({
          user_id: user.uid,
          course_id: courseId,
          completed: [],
          bookmarked: [],
          chapter_scores: {},
          chapter_stars: {},
          chapter_xp: {},
          ...cleanFields,
          last_updated: nowStr
        });

      if (insertErr) {
        // Column-missing fallback for insert too
        const isColumnMissing = insertErr.code === 'PGRST204' ||
          (insertErr.message && (insertErr.message.includes('last_active_chapter_id') || insertErr.message.includes('column')));
        if (isColumnMissing) {
          const { last_active_chapter_id, ...fallbackFields } = cleanFields; // eslint-disable-line no-unused-vars
          const { error: fallbackErr2 } = await supabase
            .from('user_progress')
            .insert({
              user_id: user.uid,
              course_id: courseId,
              completed: [],
              bookmarked: [],
              chapter_scores: {},
              chapter_stars: {},
              chapter_xp: {},
              ...fallbackFields,
              last_updated: nowStr
            });
          if (fallbackErr2) console.error('Error inserting progress (fallback):', fallbackErr2);
        } else {
          console.error('Error inserting progress:', insertErr);
        }
      }
    }
  }, []);

  // ── Set last active chapter (Auto-Resume point) ─────────────────────────────
  const setLastActiveChapter = useCallback(async (courseId, chapterId) => {
    const user = userRef.current;
    if (!user) return;
    
    // Save to localStorage as fallback
    localStorage.setItem(`strata_last_active_ch_${user.uid}_${courseId}`, chapterId);

    // Persist to database
    await persistProgress(courseId, { last_active_chapter_id: chapterId });
  }, [persistProgress]);

  // ── Manually Start Double XP Boost ──────────────────────────────────────────
  const startDoubleXpBoost = useCallback(async (minutes = 15) => {
    const user = userRef.current;
    if (!user) return;

    const boostExpiresAt = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    const stats = {
      ...xpStatsRef.current,
      boostExpiresAt
    };

    setXpStats(stats);
    await persistXpStats(user.uid, stats);
  }, [persistXpStats]);

  // ── Add XP directly to user profile (Double XP Boost compliant) ──────────────
  const addProfileXp = useCallback(() => {
    console.warn('addProfileXp client-side is deprecated.');
    return 0;
  }, []);

  // ── Toggle chapter complete ──────────────────────────────────────────────────
  const toggleChapterComplete = useCallback(async (courseId, chapterId, maxXp = 100) => {
    const user = userRef.current;
    if (!user) return;

    // Read the current progress from our state/ref
    const courseProgress = progressRef.current[courseId] || {
      completed: [],
      bookmarked: [],
      chapter_scores: {},
      chapter_stars: {},
      chapter_xp: {},
      last_active_chapter_id: null,
    };
    
    const completed = [...(courseProgress.completed || [])];
    const chapterXp = { ...(courseProgress.chapter_xp || {}) };
    const alreadyDone = completed.includes(chapterId);
    
    let nextCompleted = [];
    
    if (alreadyDone) {
      nextCompleted = completed.filter(id => id !== chapterId);
      
      // Update local state immediately (optimistic)
      setProgress(prev => ({
        ...prev,
        [courseId]: { ...courseProgress, completed: nextCompleted }
      }));
      
      // Persist to DB directly
      await persistProgress(courseId, { completed: nextCompleted });
    } else {
      nextCompleted = [...completed, chapterId];
      
      // Check XP award
      const alreadyHasXp = chapterXp[chapterId] && (chapterXp[chapterId].earned || 0) > 0;
      if (!alreadyHasXp) {
        const stats = { ...xpStatsRef.current };
        const isBoostActive = stats.boostExpiresAt && new Date(stats.boostExpiresAt).getTime() > Date.now();
        const xpEarned = maxXp * (isBoostActive ? 2 : 1);

        chapterXp[chapterId] = {
          earned: maxXp,
          max: maxXp,
          reportedAt: new Date().toISOString()
        };

        const today = getLocalDateString();
        const yesterday = getYesterdayDateString();
        const currentWeek = getWeekIdentifier();

        stats.totalXp = (stats.totalXp || 0) + xpEarned;
        
        if (stats.lastActiveDate === today) {
          stats.dailyEarned = (stats.dailyEarned || 0) + xpEarned;
        } else if (stats.lastActiveDate === yesterday) {
          stats.dailyEarned = xpEarned;
          stats.streakCount = (stats.streakCount || 0) + 1;
          stats.lastActiveDate = today;
        } else {
          stats.dailyEarned = xpEarned;
          stats.streakCount = 1;
          stats.lastActiveDate = today;
        }

        if (stats.lastActiveWeek !== currentWeek) {
          stats.weeklyXp = xpEarned;
          stats.lastActiveWeek = currentWeek;
        } else {
          stats.weeklyXp = (stats.weeklyXp || 0) + xpEarned;
        }

        // Simulate competitors
        const updatedCompetitors = (stats.competitors || []).map(comp => {
          const shouldGain = Math.random() < 0.35;
          const gain = shouldGain ? Math.floor(Math.random() * 11 + 5) : 0;
          return {
            ...comp,
            xp: (comp.xp || 0) + gain
          };
        });
        stats.competitors = updatedCompetitors;

        if (!stats.activeDates) stats.activeDates = [];
        if (!stats.activeDates.includes(today)) {
          stats.activeDates.push(today);
        }

        const practiceDays = stats.activeDates.length;
        if (!stats.leagueName || stats.leagueName === 'No League') {
          if (stats.totalXp >= 1000 && practiceDays >= 3) {
            stats.leagueName = 'Wood League';
            stats.lastLeagueChangeReason = 'qualified for Wood League';
          } else {
            stats.leagueName = 'No League';
          }
        }

        setXpStats(stats);
        await persistXpStats(user.uid, stats);
      }
      
      // Update local state immediately
      setProgress(prev => ({
        ...prev,
        [courseId]: { ...courseProgress, completed: nextCompleted, chapter_xp: chapterXp }
      }));
      
      // Persist to DB directly
      await persistProgress(courseId, { completed: nextCompleted, chapter_xp: chapterXp });
    }
  }, [persistProgress, persistXpStats]);

  // ── Toggle chapter bookmark ──────────────────────────────────────────────────
  const toggleChapterBookmark = useCallback(async (courseId, chapterId) => {
    const user = userRef.current;
    if (!user) return;

    const courseProgress = getCourseProgress(courseId);
    const bookmarked = [...courseProgress.bookmarked];
    const index = bookmarked.indexOf(chapterId);
    if (index > -1) {
      bookmarked.splice(index, 1);
    } else {
      bookmarked.push(chapterId);
    }

    await persistProgress(courseId, { bookmarked });
  }, [getCourseProgress, persistProgress]);

  // ── Set chapter score (called when module fires Strata.score()) ──────────────
  const setChapterScore = useCallback(async (courseId, chapterId, score, maxScore) => {
    const user = userRef.current;
    if (!user) return;
    const courseProgress = getCourseProgress(courseId);
    const chapter_scores = {
      ...courseProgress.chapter_scores,
      [chapterId]: { score, maxScore, reportedAt: new Date().toISOString() }
    };
    await persistProgress(courseId, { chapter_scores });
  }, [getCourseProgress, persistProgress]);

  // ── Set chapter stars (called when module fires Strata.stars()) ──────────────
  const setChapterStars = useCallback(async (courseId, chapterId, stars) => {
    const user = userRef.current;
    if (!user) return;
    const clamped = Math.max(1, Math.min(3, Math.round(stars)));
    const courseProgress = getCourseProgress(courseId);
    const chapter_stars = {
      ...courseProgress.chapter_stars,
      [chapterId]: clamped
    };
    await persistProgress(courseId, { chapter_stars });
  }, [getCourseProgress, persistProgress]);

  // ── Set chapter XP (called when module fires Strata.xp()) ───────────────────
  const setChapterXp = useCallback(async (courseId, chapterId, earned, max) => {
    const user = userRef.current;
    if (!user) return;

    const courseProgress = progressRef.current[courseId] || {
      completed: [],
      bookmarked: [],
      chapter_scores: {},
      chapter_stars: {},
      chapter_xp: {},
      last_active_chapter_id: null,
    };
    const chapterXp = { ...(courseProgress.chapter_xp || {}) };

    const clampedEarned = Math.min(Math.max(0, earned), max);
    const oldEarned = chapterXp[chapterId]?.earned || 0;
    const bestEarned = Math.max(oldEarned, clampedEarned);
    const xpDiff = bestEarned - oldEarned;

    chapterXp[chapterId] = {
      earned: bestEarned,
      max: max,
      reportedAt: new Date().toISOString()
    };

    // Update local progress state immediately
    setProgress(prev => ({
      ...prev,
      [courseId]: {
        ...courseProgress,
        chapter_xp: chapterXp
      }
    }));

    if (xpDiff > 0) {
      const stats = { ...xpStatsRef.current };
      const isBoostActive = stats.boostExpiresAt && new Date(stats.boostExpiresAt).getTime() > Date.now();
      const xpToAward = xpDiff * (isBoostActive ? 2 : 1);

      const today = getLocalDateString();
      const yesterday = getYesterdayDateString();
      const currentWeek = getWeekIdentifier();

      stats.totalXp = (stats.totalXp || 0) + xpToAward;

      if (stats.lastActiveDate === today) {
        stats.dailyEarned = (stats.dailyEarned || 0) + xpToAward;
      } else if (stats.lastActiveDate === yesterday) {
        stats.dailyEarned = xpToAward;
        stats.streakCount = (stats.streakCount || 0) + 1;
        stats.lastActiveDate = today;
      } else {
        stats.dailyEarned = xpToAward;
        stats.streakCount = 1;
        stats.lastActiveDate = today;
      }

      if (stats.lastActiveWeek !== currentWeek) {
        stats.weeklyXp = xpToAward;
        stats.lastActiveWeek = currentWeek;
      } else {
        stats.weeklyXp = (stats.weeklyXp || 0) + xpToAward;
      }

      const updatedCompetitors = (stats.competitors || []).map(comp => {
        const shouldGain = Math.random() < 0.35;
        const gain = shouldGain ? Math.floor(Math.random() * 11 + 5) : 0;
        return {
          ...comp,
          xp: (comp.xp || 0) + gain
        };
      });
      stats.competitors = updatedCompetitors;

      if (!stats.activeDates) stats.activeDates = [];
      if (!stats.activeDates.includes(today)) {
        stats.activeDates.push(today);
      }

      const practiceDays = stats.activeDates.length;
      if (!stats.leagueName || stats.leagueName === 'No League') {
        if (stats.totalXp >= 1000 && practiceDays >= 3) {
          stats.leagueName = 'Wood League';
          stats.lastLeagueChangeReason = 'qualified for Wood League';
        } else {
          stats.leagueName = 'No League';
        }
      }

      setXpStats(stats);
      await persistXpStats(user.uid, stats);
    }

    await persistProgress(courseId, { chapter_xp: chapterXp });
  }, [persistProgress, persistXpStats]);

  const isEnrolled = useCallback((courseId) => {
    return !!userRef.current && progressRef.current[courseId] !== undefined;
  }, []);

  const enrollInCourse = useCallback(async (courseId) => {
    const user = userRef.current;
    if (!user) return;
    // Read from ref to avoid re-creating this callback on every progress change
    if (progressRef.current[courseId]) return;

    const initial = {
      completed: [],
      bookmarked: [],
      chapter_scores: {},
      chapter_stars: {},
      chapter_xp: {},
      last_active_chapter_id: null,
    };
    setProgress(prev => ({ ...prev, [courseId]: initial }));
    await persistProgress(courseId, initial);
  }, [persistProgress]);

  // ── Reset course progress ────────────────────────────────────────────────────
  const resetCourseProgress = useCallback(async (courseId) => {
    const user = userRef.current;
    if (!user) return;

    const updated = {
      completed: [],
      bookmarked: [],
      chapter_scores: {},
      chapter_stars: {},
      chapter_xp: {},
    };
    setProgress(prev => ({ ...prev, [courseId]: updated }));

    const { error } = await supabase
      .from('user_progress')
      .update({
        completed:      [],
        bookmarked:     [],
        chapter_scores: {},
        chapter_stars:  {},
        chapter_xp:     {},
        last_updated:   new Date().toISOString()
      })
      .eq('user_id', user.uid)
      .eq('course_id', courseId);

    if (error) console.error('Error resetting progress:', error);
  }, []);

  // ── Compute completion rate ───────────────────────────────────────────────────
  const getCourseCompletionRate = useCallback((course) => {
    if (!course || !course.curriculum) return 0;

    const allChapters = [];
    for (const mod of course.curriculum) {
      for (const item of mod.items) {
        if (item.subItems && item.subItems.length > 0) {
          for (const sub of item.subItems) allChapters.push(sub.id);
        } else {
          allChapters.push(item.id);
        }
      }
    }

    if (allChapters.length === 0) return 0;

    const { completed } = getCourseProgress(course.id);
    const completedCount = completed.filter(id => allChapters.includes(id)).length;
    return Math.round((completedCount / allChapters.length) * 100);
  }, [getCourseProgress]);

  return (
    <ProgressContext.Provider value={{
      getCourseProgress,
      isChapterCompleted,
      isChapterBookmarked,
      toggleChapterComplete,
      toggleChapterBookmark,
      getCourseCompletionRate,
      resetCourseProgress,
      isEnrolled,
      enrollInCourse,
      // ─── v2: score / stars / XP ───
      getChapterScore,
      getChapterStars,
      getChapterXp,
      getCourseXp,
      getTotalXp,
      setChapterScore,
      setChapterStars,
      setChapterXp,
      setLastActiveChapter,
      // ─── v3: Gamification ───
      xpStats,
      getLevelInfo,
      startDoubleXpBoost,
      addProfileXp,
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider');
  return ctx;
}
