/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../hooks/useAuth';
import {
  uploadChapterHtml,
  fetchChapterHtml,
  deleteChapterObject,
  deleteCourseChapterObjects,
  sanitizeLearningContentForDb,
  hasChapterContent,
} from '../utils/chapterStorage';

const CourseContext = createContext(null);

// ── Local chapter-file metadata cache (optional editor preview) ───────────────
const CHAPTER_FILES_KEY = 'strata_chapter_files';

function saveLocalChapterFiles(files) {
  try {
    const slim = {};
    for (const [id, entry] of Object.entries(files || {})) {
      if (!entry) continue;
      const meta = { ...entry };
      delete meta.html;
      delete meta.signature;
      slim[id] = meta;
    }
    localStorage.setItem(CHAPTER_FILES_KEY, JSON.stringify(slim));
  } catch {
    // Storage quota exceeded or private mode – silently fail
  }
}

function normalizeCourse(raw) {
  return {
    ...raw,
    totalChapters: raw.total_chapters || raw.totalChapters || 0,
    completionRate: raw.completion_rate || raw.completionRate || 0,
    lastUpdated: raw.last_updated || raw.lastUpdated || '',
    createdAt: raw.created_at || raw.createdAt || '',
    updatedAt: raw.updated_at || raw.updatedAt || '',
    creatorId: raw.creator_id || raw.creatorId || '',
    creatorName: raw.creator_name || raw.creatorName || '',
    creatorInitials: raw.creator_initials || raw.creatorInitials || '',
    creatorBio: raw.creator_bio || raw.creatorBio || '',
    creatorSpecialty: raw.creator_specialty || raw.creatorSpecialty || '',
    creatorCourses: raw.creator_courses || raw.creatorCourses || 0,
    creatorStudents: raw.creator_students || raw.creatorStudents || 0,
    coverPhoto: raw.cover_photo || raw.coverPhoto || '',
    learningPoints: raw.learning_points || raw.learningPoints || [],
    curriculum: raw.curriculum || [],
    discussion: raw.discussion || [],
    learningContent: raw.learning_content || raw.learningContent || {},
  };
}

export function CourseProvider({ children }) {
  const { user } = useAuth();
  const [chapterFiles, setChapterFiles] = useState({});
  const [courses, setCourses] = useState([]);
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const htmlCacheRef = useRef(new Map());
  const coursesRef = useRef(courses);

  useEffect(() => {
    coursesRef.current = courses;
  }, [courses]);

  useEffect(() => {
    let active = true;
    const load = () => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(CHAPTER_FILES_KEY);
        setChapterFiles(raw ? JSON.parse(raw) : {});
      } catch {
        setChapterFiles({});
      }
    };
    const timer = setTimeout(load, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user?.uid]);

  useEffect(() => {
    async function fetchCourses() {
      setLoading(true);
      const { data, error } = await supabase.from('courses').select('*');

      if (error) {
        console.error('Error loading courses:', error);
        setCourses([]);
      } else {
        setCourses((data || []).map(normalizeCourse));
      }
      setLoading(false);
    }

    fetchCourses();
  }, [user?.uid]);

  useEffect(() => {
    if (!user) {
      const timer = setTimeout(() => {
        setIsPro(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    async function fetchProStatus() {
      const { data } = await supabase
        .from('profiles')
        .select('is_pro')
        .eq('id', user.uid)
        .single();

      setIsPro(data?.is_pro || false);
    }

    fetchProStatus();
  }, [user]);

  const upgradeToPro = useCallback(async () => {
    if (!user) return;
    setIsPro(true);
    const { error } = await supabase
      .from('profiles')
      .update({ is_pro: true, updated_at: new Date().toISOString() })
      .eq('id', user.uid);

    if (error) {
      console.error('Error upgrading to Pro:', error);
      setIsPro(false);
    }
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  function serializeCourse(course) {
    return {
      id: course.id,
      title: course.title || '',
      description: course.description || '',
      tag: course.tag || '',
      category: course.category || 'Technology',
      level: course.level || 'Beginner',
      status: course.status || 'draft',
      creator_id: course.creatorId || null,
      creator_name: course.creatorName || null,
      creator_initials: course.creatorInitials || null,
      creator_bio: course.creatorBio || null,
      creator_specialty: course.creatorSpecialty || null,
      creator_courses: course.creatorCourses || 0,
      creator_students: course.creatorStudents || 0,
      enrolled: course.enrolled || 0,
      completion_rate: course.completionRate || 0,
      modules: course.modules || 0,
      total_chapters: course.totalChapters || 0,
      hours: typeof course.hours === 'string' ? parseInt(course.hours) || 0 : course.hours || 0,
      cover_photo: course.coverPhoto || null,
      curriculum: course.curriculum || [],
      discussion: course.discussion || [],
      learning_content: sanitizeLearningContentForDb(course.learningContent || {}),
      learning_points: course.learningPoints || [],
    };
  }

  const saveCourse = useCallback(async (updatedCourse) => {
    if (!user) {
      console.error('Unauthorized: Must be logged in to save courses.');
      return;
    }

    const existingCourse = coursesRef.current.find(c => c.id === updatedCourse.id);
    const isNew = updatedCourse.id === 'new' || !existingCourse;
    const isAdmin = user?.role === 'admin';
    const isCreator = isNew || (existingCourse.creatorId === user?.uid);

    if (!isAdmin && !isCreator) {
      console.error('Unauthorized: You can only edit your own courses.');
      return;
    }

    const now = new Date().toISOString();
    let savedId = updatedCourse.id;

    const creatorName = user?.displayName || user?.email?.split('@')[0] || 'Unknown';
    const creatorInitials = creatorName
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    let dbCourse = {};

    if (updatedCourse.id === 'new') {
      savedId = crypto.randomUUID();
      dbCourse = {
        ...serializeCourse(updatedCourse),
        id: savedId,
        status: 'draft',
        enrolled: 0,
        completion_rate: 0,
        last_updated: now,
        creator_id: user?.uid || 'unknown',
        creator_name: creatorName,
        creator_initials: creatorInitials,
        created_at: now,
        updated_at: now
      };

      const { error } = await supabase.from('courses').insert(dbCourse);
      if (error) console.error('Error saving new course:', error);
    } else {
      dbCourse = {
        ...serializeCourse(updatedCourse),
        last_updated: now,
        updated_at: now,
        creator_id: updatedCourse.creatorId || user?.uid || 'unknown',
        creator_name: updatedCourse.creatorName || creatorName,
        creator_initials: updatedCourse.creatorInitials || creatorInitials,
      };

      const { error } = await supabase.from('courses').upsert(dbCourse);
      if (error) console.error('Error updating course:', error);
    }

    setCourses(prev => {
      const normalized = normalizeCourse(dbCourse);
      const existing = prev.find(c => c.id === savedId);
      if (existing) {
        return prev.map(c => c.id === savedId ? normalized : c);
      }
      return [...prev, normalized];
    });

    return savedId;
  }, [user]);

  const publishCourse = useCallback(async (courseId) => {
    if (!user) {
      console.error('Unauthorized: Must be logged in to publish courses.');
      return;
    }

    const existing = courses.find(c => c.id === courseId);
    const isAdmin = user?.role === 'admin';
    const isCreator = existing && (existing.creatorId === user?.uid);

    if (!isAdmin && !isCreator) {
      console.error('Unauthorized: You can only publish your own courses.');
      return;
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('courses')
      .update({ status: 'published', last_updated: now, updated_at: now })
      .eq('id', courseId);

    if (error) {
      console.error('Error publishing course:', error);
      return;
    }

    setCourses(prev =>
      prev.map(c => c.id === courseId
        ? { ...c, status: 'published', last_updated: now }
        : c
      )
    );
  }, [user, courses]);

  const deleteCourse = useCallback(async (courseId) => {
    if (!user) {
      console.error('Unauthorized: Must be logged in to delete courses.');
      return;
    }

    const existing = courses.find(c => c.id === courseId);
    const isAdmin = user?.role === 'admin';
    const isCreator = existing && (existing.creatorId === user?.uid);

    if (!isAdmin && !isCreator) {
      console.error('Unauthorized: You can only delete your own courses.');
      return;
    }

    try {
      await deleteCourseChapterObjects(courseId);
    } catch (err) {
      console.error('Error deleting chapter objects from Tigris:', err);
    }

    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId);

    if (error) {
      console.error('Error deleting course:', error);
      return;
    }

    for (const key of htmlCacheRef.current.keys()) {
      if (key.startsWith(`${courseId}:`)) {
        htmlCacheRef.current.delete(key);
      }
    }

    setCourses(prev => prev.filter(c => c.id !== courseId));
  }, [user, courses]);

  const getChapterMetadata = useCallback((chapterId, courseId) => {
    if (chapterFiles[chapterId] && hasChapterContent(chapterFiles[chapterId])) {
      return chapterFiles[chapterId];
    }
    if (courseId) {
      const course = courses.find(c => c.id === courseId);
      const entry = course?.learningContent?.[chapterId];
      if (hasChapterContent(entry)) return entry;
    }
    for (const course of courses) {
      const entry = course.learningContent?.[chapterId];
      if (hasChapterContent(entry)) return entry;
    }
    return null;
  }, [chapterFiles, courses]);

  /** @deprecated Use getChapterMetadata — kept for editor UploadZone */
  const getChapterFile = getChapterMetadata;

  const fetchChapterHtmlContent = useCallback(async (chapterId, courseId) => {
    const meta = getChapterMetadata(chapterId, courseId);
    if (!meta) return null;

    if (meta.html) {
      return { ...meta, html: meta.html };
    }

    if (!meta.storageKey || !courseId) {
      return null;
    }

    const cacheKey = `${courseId}:${meta.storageKey}`;
    const cached = htmlCacheRef.current.get(cacheKey);
    if (cached) {
      return { ...meta, html: cached };
    }

    const html = await fetchChapterHtml(courseId, meta.storageKey);
    htmlCacheRef.current.set(cacheKey, html);
    return { ...meta, html };
  }, [getChapterMetadata]);

  const uploadChapterFile = useCallback(async (courseId, chapterId, file) => {
    const currentCourse = courses.find(c => c.id === courseId);
    if (!currentCourse) {
      throw new Error('Course not found');
    }

    const isAdmin = user?.role === 'admin';
    const isCreator = currentCourse.creatorId === user?.uid;

    if (!isAdmin && !isCreator) {
      throw new Error('Unauthorized: You can only modify your own courses.');
    }

    const { storageKey, etag, size } = await uploadChapterHtml(courseId, chapterId, file);

    const fileData = {
      name: file.name,
      storageKey,
      size: size ?? file.size,
      uploadedAt: new Date().toISOString(),
      uploadedBy: user?.uid || 'unknown',
      contentType: file.type || 'text/html',
      ...(etag ? { etag } : {}),
    };

    const cacheKey = `${courseId}:${storageKey}`;
    htmlCacheRef.current.delete(cacheKey);

    const updated = { ...chapterFiles, [chapterId]: fileData };
    setChapterFiles(updated);
    saveLocalChapterFiles(updated);

    const updatedCourse = {
      ...currentCourse,
      learningContent: {
        ...(currentCourse.learningContent || {}),
        [chapterId]: fileData,
      },
    };
    await saveCourse(updatedCourse);

    return storageKey;
  }, [user, chapterFiles, courses, saveCourse]);

  const removeChapterFile = useCallback(async (courseId, chapterId) => {
    const currentCourse = courses.find(c => c.id === courseId);
    if (!currentCourse) return;

    const isAdmin = user?.role === 'admin';
    const isCreator = currentCourse.creatorId === user?.uid;

    if (!isAdmin && !isCreator) {
      console.error('Unauthorized: You can only modify your own courses.');
      return;
    }

    const existing = currentCourse.learningContent?.[chapterId] ||
      chapterFiles[chapterId];

    if (existing?.storageKey) {
      try {
        await deleteChapterObject(courseId, existing.storageKey);
      } catch (err) {
        console.error('Error deleting chapter object from Tigris:', err);
      }
      htmlCacheRef.current.delete(`${courseId}:${existing.storageKey}`);
    }

    const updated = { ...chapterFiles };
    delete updated[chapterId];
    setChapterFiles(updated);
    saveLocalChapterFiles(updated);

    const newLearningContent = { ...(currentCourse.learningContent || {}) };
    delete newLearningContent[chapterId];
    const updatedCourse = {
      ...currentCourse,
      learningContent: newLearningContent,
    };
    await saveCourse(updatedCourse);
  }, [user, chapterFiles, courses, saveCourse]);

  return (
    <CourseContext.Provider value={{
      chapterFiles,
      courses,
      setCourses,
      isPro,
      loading,
      saveCourse,
      publishCourse,
      deleteCourse,
      upgradeToPro,
      uploadChapterFile,
      removeChapterFile,
      getChapterFile,
      getChapterMetadata,
      fetchChapterHtmlContent,
    }}>
      {children}
    </CourseContext.Provider>
  );
}

export function useCourseContext() {
  const ctx = useContext(CourseContext);
  if (!ctx) throw new Error('useCourseContext must be used within CourseProvider');
  return ctx;
}
