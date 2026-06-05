import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { useCourseContext } from '../context/CourseContext';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../utils/supabase';

// Helper for formatting age
function formatAge(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

const NAV_GROUPS = [
  { label: 'Overview', items: ['Dashboard', 'Analytics', 'Revenue'] },
  { label: 'Content',  items: ['My Courses', 'Course Editor', 'Media Library'] },
  { label: 'Community', items: ['Discussions', 'Students'] },
  { label: 'Account',  items: ['Profile & Bio', 'Settings'] },
];

function StudioPanel({ children, style, ...props }) {
  return (
    <div className="studio-panel" style={{ position: 'relative', ...style }} {...props}>
      <div className="corner-bracket top-left"></div>
      <div className="corner-bracket top-right"></div>
      <div className="corner-bracket bottom-left"></div>
      <div className="corner-bracket bottom-right"></div>
      {children}
    </div>
  );
}

// Upload to ImgBB via client-side AJAX with progress tracking
function uploadToImgBB(file, key, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.imgbb.com/1/upload?key=${key}`);
    
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };
    
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const resp = JSON.parse(xhr.responseText);
          if (resp && resp.data && resp.data.url) {
            resolve(resp.data.url);
          } else {
            reject(new Error(resp.error?.message || 'Failed to upload to ImgBB'));
          }
        } catch (e) {
          reject(new Error('Invalid response from ImgBB'));
        }
      } else {
        reject(new Error(`ImgBB upload failed with status ${xhr.status}`));
      }
    };
    
    xhr.onerror = () => reject(new Error('ImgBB upload connection error'));
    
    const formData = new FormData();
    formData.append('image', file);
    xhr.send(formData);
  });
}

// Upload to Catbox.moe with progress tracking
function uploadToCatbox(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    // Use local Vite proxy in development to bypass CORS & proxy limitations (e.g. 412 status code)
    const uploadUrl = import.meta.env.DEV
      ? '/api-catbox/user/api.php'
      : 'https://corsproxy.io/?url=https%3A%2F%2Fcatbox.moe%2Fuser%2Fapi.php';
      
    xhr.open('POST', uploadUrl);
    
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };
    
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const responseText = xhr.responseText.trim();
        if (responseText && responseText.startsWith('http')) {
          resolve(responseText);
        } else {
          reject(new Error(responseText || 'Failed to upload to Catbox'));
        }
      } else {
        reject(new Error(`Catbox upload failed with status ${xhr.status}`));
      }
    };
    
    xhr.onerror = () => reject(new Error('Catbox upload connection error'));
    
    const formData = new FormData();
    formData.append('reqtype', 'fileupload');
    formData.append('fileToUpload', file);
    xhr.send(formData);
  });
}

// Helper to format file sizes
function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// Helper to check media duration dynamically on client side
function checkMediaDuration(file) {
  return new Promise((resolve) => {
    const isVideo = file.type.startsWith('video/');
    const element = document.createElement(isVideo ? 'video' : 'audio');
    element.preload = 'metadata';
    element.onloadedmetadata = () => {
      resolve(element.duration);
      URL.revokeObjectURL(element.src);
    };
    element.onerror = () => {
      resolve(null);
    };
    element.src = URL.createObjectURL(file);
  });
}

export default function CreatorStudio() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [statusFilter, setStatusFilter] = useState('all');
  const { courses, publishCourse, deleteCourse } = useCourseContext();
  const { user: currentUser, updateUser } = useAuth();

  // Media Library states
  const [mediaList, setMediaList] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const fileInputRef = useRef(null);

  // New Categorization, Search, Sort & Replace states
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'name' | 'size-desc' | 'size-asc'

  const [activeReplaceItem, setActiveReplaceItem] = useState(null);
  const [replaceTab, setReplaceTab] = useState('file'); // 'file' | 'url'
  const [replaceUrl, setReplaceUrl] = useState('');
  const [replaceName, setReplaceName] = useState('');
  const [replaceType, setReplaceType] = useState('image/png');
  const [replaceFileUploading, setReplaceFileUploading] = useState(false);
  const [replaceUploadProgress, setReplaceUploadProgress] = useState(0);
  const [replaceStatusText, setReplaceStatusText] = useState('');
  const replaceFileInputRef = useRef(null);

  const getMediaCategory = (type = '') => {
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('audio/')) return 'audio';
    if (type.startsWith('video/')) return 'video';
    return 'document';
  };

  const filteredAndSortedMedia = useMemo(() => {
    let list = [...mediaList];

    // 1. Filter by category
    if (selectedCategory !== 'all') {
      list = list.filter(item => getMediaCategory(item.type) === selectedCategory);
    }

    // 2. Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(item => 
        item.name.toLowerCase().includes(q) || 
        item.id.toLowerCase().includes(q)
      );
    }

    // 3. Sort
    list.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'size-desc') {
        return b.size - a.size;
      }
      if (sortBy === 'size-asc') {
        return a.size - b.size;
      }
      return 0;
    });

    return list;
  }, [mediaList, selectedCategory, searchQuery, sortBy]);

  const categoryCounts = useMemo(() => {
    const counts = { all: mediaList.length, image: 0, audio: 0, video: 0, document: 0 };
    mediaList.forEach(item => {
      const cat = getMediaCategory(item.type);
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    });
    return counts;
  }, [mediaList]);

  // Initialize/load stored media
  useEffect(() => {
    const storedMedia = localStorage.getItem('strata_uploaded_media');
    if (storedMedia) {
      try {
        setMediaList(JSON.parse(storedMedia)); // eslint-disable-line react-hooks/set-state-in-effect
      } catch (e) {
        console.error('Error parsing stored media:', e);
      }
    }
  }, []);

  const generateUniqueMediaId = async (creatorId) => {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let id = '';
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 100) {
      id = '';
      for (let i = 0; i < 4; i++) {
        id += chars[Math.floor(Math.random() * chars.length)];
      }
      try {
        const { data, error } = await supabase
          .from('creator_media')
          .select('media_id')
          .eq('creator_id', creatorId)
          .eq('media_id', id)
          .maybeSingle();
        if (!error && !data) {
          isUnique = true;
        }
      } catch (err) {
        console.warn("Collision check failed, using generated ID:", err);
        isUnique = true;
      }
      attempts++;
    }
    return id;
  };

  const addMediaItem = async (name, size, type, url) => {
    const creatorId = currentUser?.id || 'unknown';
    const mediaId = await generateUniqueMediaId(creatorId);
    
    const newItem = {
      id: mediaId,
      name,
      size,
      type,
      url,
      createdAt: new Date().toISOString()
    };

    try {
      const { error } = await supabase
        .from('creator_media')
        .insert({
          creator_id: creatorId,
          media_id: mediaId,
          name,
          size,
          type,
          url
        });
      if (error) {
        console.error('Error inserting media mapping in Supabase:', error);
      }
    } catch (err) {
      console.error('Failed to sync media mapping to Supabase:', err);
    }

    setMediaList(prev => {
      const updated = [newItem, ...prev];
      localStorage.setItem('strata_uploaded_media', JSON.stringify(updated));
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'strata_uploaded_media',
        newValue: JSON.stringify(updated)
      }));
      return updated;
    });
  };

  const deleteMediaItem = async (id) => {
    if (confirm('Are you sure you want to delete this media item?')) {
      const creatorId = currentUser?.id || 'unknown';
      try {
        const { error } = await supabase
          .from('creator_media')
          .delete()
          .eq('creator_id', creatorId)
          .eq('media_id', id);
        if (error) {
          console.error('Error deleting media mapping from Supabase:', error);
        }
      } catch (err) {
        console.error('Failed to delete media mapping from Supabase:', err);
      }

      setMediaList(prev => {
        const updated = prev.filter(item => item.id !== id);
        localStorage.setItem('strata_uploaded_media', JSON.stringify(updated));
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'strata_uploaded_media',
          newValue: JSON.stringify(updated)
        }));
        return updated;
      });
    }
  };

  const replaceMediaItem = async (id, newName, newSize, newType, newUrl) => {
    const creatorId = currentUser?.id || 'unknown';
    const updatedItem = {
      id,
      name: newName,
      size: newSize,
      type: newType,
      url: newUrl,
      createdAt: new Date().toISOString()
    };

    try {
      const { error } = await supabase
        .from('creator_media')
        .update({
          name: newName,
          size: newSize,
          type: newType,
          url: newUrl
        })
        .eq('creator_id', creatorId)
        .eq('media_id', id);
      if (error) {
        console.error('Error updating media mapping in Supabase:', error);
      }
    } catch (err) {
      console.error('Failed to sync updated media mapping to Supabase:', err);
    }

    setMediaList(prev => {
      const updated = prev.map(item => item.id === id ? updatedItem : item);
      localStorage.setItem('strata_uploaded_media', JSON.stringify(updated));
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'strata_uploaded_media',
        newValue: JSON.stringify(updated)
      }));
      return updated;
    });

    setActiveReplaceItem(null);
  };

  const openReplaceModal = (item) => {
    setActiveReplaceItem(item);
    setReplaceTab('file');
    setReplaceUrl('');
    setReplaceName(item.name);
    setReplaceType(item.type);
    setReplaceFileUploading(false);
    setReplaceUploadProgress(0);
    setReplaceStatusText('');
  };

  const handleReplaceFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeReplaceItem) return;

    const isVideo = file.type.startsWith('video/');
    setReplaceFileUploading(true);
    setReplaceUploadProgress(0);

    try {
      if (isVideo) {
        setReplaceStatusText("Analyzing video file...");
        const duration = await checkMediaDuration(file);
        if (duration && duration > 180) {
          alert("Videos longer than 3 minutes must be hosted on YouTube. Catbox.moe is reserved for short HD videos under 3 minutes.");
          setReplaceFileUploading(false);
          return;
        }
      }

      const fileTypeLabel = file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : isVideo ? 'video' : 'document';
      setReplaceStatusText(`Uploading ${fileTypeLabel} to Catbox.moe...`);
      const url = await uploadToCatbox(file, setReplaceUploadProgress);
      await replaceMediaItem(activeReplaceItem.id, file.name, file.size, file.type, url);
    } catch (err) {
      console.error("Replace upload error:", err);
      alert(err.message || "Failed to upload replacement file. Please try again.");
    } finally {
      setReplaceFileUploading(false);
      if (replaceFileInputRef.current) replaceFileInputRef.current.value = "";
    }
  };

  const handleReplaceUrl = async (e) => {
    e.preventDefault();
    if (!activeReplaceItem || !replaceUrl.trim()) return;

    const newUrl = replaceUrl.trim();
    const newName = replaceName.trim() || newUrl.split('/').pop() || 'replaced_media';
    const newType = replaceType;
    const newSize = 0; // fallback for URLs

    await replaceMediaItem(activeReplaceItem.id, newName, newSize, newType, newUrl);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');
    
    setUploading(true);
    setUploadProgress(0);
    
    try {
      if (isVideo) {
        setUploadStatusText("Analyzing video file...");
        const duration = await checkMediaDuration(file);
        
        if (duration && duration > 180) {
          alert("Videos longer than 3 minutes must be hosted on YouTube. Catbox.moe is reserved for short HD videos under 3 minutes.");
          setUploading(false);
          return;
        }
      }
      
      const fileTypeLabel = isImage ? 'image' : isAudio ? 'audio' : isVideo ? 'video' : 'document';
      setUploadStatusText(`Uploading ${fileTypeLabel} to Catbox.moe...`);
      const url = await uploadToCatbox(file, setUploadProgress);
      addMediaItem(file.name, file.size, file.type, url);
    } catch (error) {
      console.error("Upload error:", error);
      alert(error.message || "Failed to upload file. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  
  // Dynamic profile states
  const [profileName, setProfileName] = useState('');
  const [profileTitle, setProfileTitle] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [studioDiscussions, setStudioDiscussions] = useState([]);
  const [loadingDiscussions, setLoadingDiscussions] = useState(false);

  // Fetch discussions when activeNav changes to 'Discussions'
  useEffect(() => {
    if (activeNav !== 'Discussions' || !currentUser) return;

    async function fetchStudioDiscussions() {
      setLoadingDiscussions(true);
      const { data, error } = await supabase
        .from('course_discussions')
        .select(`
          id,
          parent_id,
          title,
          content,
          created_at,
          courses!inner (
            title,
            creator_id
          ),
          profiles (
            display_name
          )
        `)
        .eq('courses.creator_id', currentUser.id);

      if (error) {
        console.error('Error fetching studio discussions:', error);
      } else if (data) {
        // Map to display structure (only top level discussions)
        const parentThreads = data.filter(d => !d.parent_id);
        const mapped = parentThreads.map(t => {
          const replies = data.filter(r => r.parent_id === t.id);
          return {
            id: t.id,
            courseName: t.courses?.title || 'Unknown Course',
            text: t.title,
            author: t.profiles?.display_name || 'Learner',
            replies: replies.length,
            age: formatAge(t.created_at)
          };
        });

        // Sort by id/date descending
        mapped.sort((a, b) => b.id.localeCompare(a.id));
        setStudioDiscussions(mapped);
      }
      setLoadingDiscussions(false);
    }

    fetchStudioDiscussions();
  }, [activeNav, currentUser]);

  // Sync profile states once currentUser loads
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name || ''); // eslint-disable-line react-hooks/set-state-in-effect
      setProfileTitle(currentUser.specialty || '');
      setProfileBio(currentUser.bio || '');
    }
  }, [currentUser]);

  // Settings states
  const [emailEnrolled, setEmailEnrolled] = useState(true);
  const [emailReplies, setEmailReplies] = useState(true);
  const [customDomain, setCustomDomain] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const handleNavClick = (item) => {
    setActiveNav(item);
    if (item === 'Course Editor') {
      navigate('/editor');
    }
  };

  // Filter courses created by current user
  const allCreatorCourses = useMemo(() => {
    if (!currentUser) return [];
    return courses.filter(c => c.creatorId === currentUser.id);
  }, [courses, currentUser]);

  // Apply course status filter
  const myCourses = useMemo(() => {
    if (!currentUser) return [];
    if (statusFilter === 'all') return allCreatorCourses;
    return allCreatorCourses.filter(c => c.status === statusFilter);
  }, [allCreatorCourses, statusFilter, currentUser]);

  // Dynamic statistics
  const stats = useMemo(() => {
    const enrolledCount = allCreatorCourses.reduce((sum, c) => sum + (c.enrolled || 0), 0);
    const draftCount = allCreatorCourses.filter(c => c.status === 'draft').length;
    const publishedCount = allCreatorCourses.filter(c => c.status === 'published').length;
    const revenue = enrolledCount * 49;
    
    return [
      { label: 'Total students', value: String(enrolledCount), delta: '', up: true },
      { label: 'Active courses', value: String(publishedCount), delta: `${draftCount} in draft`, up: draftCount > 0 },
      { label: 'Avg. completion', value: '—', delta: '', up: true },
      { label: 'Revenue (Est.)', value: `$${revenue.toLocaleString()}`, delta: '', up: true },
    ];
  }, [allCreatorCourses]);

  const handleFilterClick = () => {
    setStatusFilter(prev => {
      if (prev === 'all') return 'published';
      if (prev === 'published') return 'draft';
      if (prev === 'draft') return 'review';
      return 'all';
    });
  };

  const handleExportClick = () => {
    const headers = ['ID', 'Title', 'Status', 'Modules', 'Total Chapters', 'Enrolled Students', 'Completion Rate', 'Last Updated'];
    const rows = allCreatorCourses.map(c => [
      c.id,
      `"${c.title.replace(/"/g, '""')}"`,
      c.status,
      c.modules,
      c.totalChapters,
      c.enrolled,
      `${c.completionRate}%`,
      c.lastUpdated
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "strata_courses_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateUser({ name: profileName, specialty: profileTitle, bio: profileBio });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  const STATUS_MAP = {
    published: 'published',
    draft:     'draft',
    review:    'review',
  };

  if (!currentUser) {
    return (
      <div className="screen active" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-muted)' }}>
        Loading Studio Profile...
      </div>
    );
  }

  return (
    <div className="screen active creator-studio-page-screen" style={{ position: 'relative', overflowX: 'hidden' }}>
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

      <div className="creator-layout">
        {/* ── Sidebar ── */}
        <aside className="creator-sidebar" style={{ position: 'relative' }}>
          <div className="corner-bracket top-left"></div>
          <div className="corner-bracket top-right"></div>
          <div className="corner-bracket bottom-left"></div>
          <div className="corner-bracket bottom-right"></div>
          {NAV_GROUPS.map((group, gi) => (
            <div
              key={group.label}
              className="cs-group"
              style={gi > 0 ? { borderTop: '1px solid var(--border)', paddingTop: '16px' } : {}}
            >
              <div className="cs-group-label">{group.label}</div>
              {group.items.map(item => (
                <div
                  key={item}
                  id={`cs-nav-${item.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`cs-item ${activeNav === item ? 'active' : ''}`}
                  onClick={() => handleNavClick(item)}
                >
                  <div className="cs-dot"></div>
                  {item}
                </div>
              ))}
            </div>
          ))}
        </aside>

        {/* ── Main Content ── */}
        <main className="creator-main">
          <div className="creator-topbar">
            <div>
              <div className="section-label" style={{ marginBottom: '4px' }}>Creator Studio</div>
              <div className="creator-greeting">Good morning, {currentUser.name.split(' ')[0]}</div>
            </div>
            <Button variant="primary" id="new-course-btn" onClick={() => navigate('/editor/new')}>
              + New course
            </Button>
          </div>

          {activeNav === 'Dashboard' || activeNav === 'My Courses' ? (
            <>
              {/* Stats */}
              <div className="stats-row">
                {stats.map(s => (
                  <div className="stat-card" key={s.label} style={{ position: 'relative' }}>
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>
                    <div className="sc-label">{s.label}</div>
                    <div className="sc-value">{s.value}</div>
                    <div className={`sc-delta ${s.up ? 'up' : 'neutral'}`}>{s.delta}</div>
                  </div>
                ))}
              </div>

              {/* Courses table */}
              <div className="table-wrap" style={{ marginTop: '20px', position: 'relative' }}>
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div className="table-topbar">
                  <span className="table-topbar-title">Your courses</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="outline" size="sm" id="filter-courses-btn" onClick={handleFilterClick}>
                      Filter: {statusFilter === 'all' ? 'All' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                    </Button>
                    <Button variant="outline" size="sm" id="export-courses-btn" onClick={handleExportClick}>Export</Button>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Status</th>
                      <th>Modules</th>
                      <th>Students</th>
                      <th>Completion</th>
                      <th>Last updated</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {myCourses.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                          No courses found matching criteria.
                        </td>
                      </tr>
                    ) : (
                      myCourses.map(course => (
                        <tr key={course.id}>
                          <td>
                            <div className="t-course-name">{course.title}</div>
                            <div className="t-course-meta">{course.modules} modules · {course.totalChapters} chapters</div>
                          </td>
                          <td>
                            <span className={`status ${STATUS_MAP[course.status] || 'draft'}`}>
                              {course.status === 'review' ? 'In Review' : course.status.charAt(0).toUpperCase() + course.status.slice(1)}
                            </span>
                          </td>
                          <td>{course.modules}</td>
                          <td style={{ color: course.enrolled === 0 ? 'var(--text-light)' : undefined }}>
                            {course.enrolled || '—'}
                          </td>
                          <td>
                            {course.completionRate > 0 ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div className="progress-track" style={{ width: '80px' }}>
                                  <div className="progress-fill" style={{ width: `${course.completionRate}%` }}></div>
                                </div>
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{course.completionRate}%</span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                {course.status === 'draft' ? 'Not published' : 'Pending review'}
                              </span>
                            )}
                          </td>
                          <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{course.lastUpdated}</td>
                          <td>
                            <div className="row-actions">
                              <Button
                                variant="ghost"
                                size="sm"
                                id={`edit-course-${course.id}`}
                                onClick={() => navigate(`/editor/${course.id}`)}
                              >Edit</Button>
                              {course.status === 'draft' ? (
                                <>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    id={`publish-course-${course.id}`}
                                    onClick={() => publishCourse(course.id)}
                                  >Publish</Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    style={{ color: 'var(--error)' }}
                                    id={`delete-course-${course.id}`}
                                    onClick={() => { if (confirm('Delete this course?')) deleteCourse(course.id); }}
                                  >Delete</Button>
                                </>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  id={`view-course-${course.id}`}
                                  onClick={() => navigate(`/course/${course.id}`)}
                                >View</Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : activeNav === 'Analytics' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Course Performance Analytics</h3>
              <p className="studio-panel__desc">Analyze student progress, quiz performance, and active engagement metrics.</p>
              <div className="empty-state empty-state--lg">No analytics data available for your courses yet. Check back once students enroll and complete modules.</div>
            </StudioPanel>
          ) : activeNav === 'Revenue' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Revenue & Payouts</h3>
              <p className="studio-panel__desc">Overview of subscriber billing, lifetime packages, and payouts scheduled.</p>
              <div className="empty-state empty-state--lg">No revenue data available yet.</div>
            </StudioPanel>
          ) : activeNav === 'Media Library' ? (
            <StudioPanel>
              <div className="studio-panel__header" style={{ marginBottom: '16px' }}>
                <div>
                  <h3 className="studio-panel__title">Media Library</h3>
                  <p className="studio-panel__desc">Manage and host your study assets. All media files are hosted on Catbox.moe.</p>
                </div>
              </div>

              {/* Uploading Overlay */}
              {uploading && (
                <div className="upload-progress-overlay">
                  <span className="upload-progress-text">{uploadStatusText}</span>
                  <div className="upload-progress-bar">
                    <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }}></div>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{uploadProgress}%</span>
                </div>
              )}

              {/* Drag and Drop Uploader Area */}
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileUpload}
                accept="*"
              />
              <div 
                className="media-uploader"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('is-dragover'); }}
                onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove('is-dragover'); }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('is-dragover');
                  const file = e.dataTransfer?.files?.[0];
                  if (file) {
                    handleFileUpload({ target: { files: [file] } });
                  }
                }}
              >
                <div className="media-uploader__icon">⇪</div>
                <h4 className="media-uploader__title">Drag & Drop file here, or click to browse</h4>
                <p className="media-uploader__desc">Supports Images, Audio, Videos under 3 min, and Documents/Files (Hosted on Catbox.moe)</p>
              </div>

              {/* Category Filters Bar */}
              <div className="media-filter-bar">
                {[
                  { id: 'all', label: 'All Assets', icon: '📁' },
                  { id: 'image', label: 'Images', icon: '🖼️' },
                  { id: 'audio', label: 'Audio', icon: '🔊' },
                  { id: 'video', label: 'Videos', icon: '🎥' },
                  { id: 'document', label: 'Documents', icon: '📄' }
                ].map(cat => (
                  <button
                    key={cat.id}
                    className={`media-filter-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    <span className="media-filter-btn__icon">{cat.icon}</span>
                    <span className="media-filter-btn__label">{cat.label}</span>
                    <span className="media-filter-btn__count">{categoryCounts[cat.id]}</span>
                  </button>
                ))}
              </div>

              {/* Search and Sort controls */}
              <div className="media-controls-row">
                <div className="media-search-wrapper">
                  <input
                    type="text"
                    className="media-search-input"
                    placeholder="Search media by name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="media-search-clear" onClick={() => setSearchQuery('')}>✕</button>
                  )}
                </div>

                <div className="media-sort-wrapper">
                  <span className="media-sort-label">Sort by</span>
                  <select
                    className="media-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Date Uploaded (Newest)</option>
                    <option value="oldest">Date Uploaded (Oldest)</option>
                    <option value="name">Name (A-Z)</option>
                    <option value="size-desc">Size (Largest)</option>
                    <option value="size-asc">Size (Smallest)</option>
                  </select>
                </div>
              </div>

              {/* Media List Grid */}
              {mediaList.length === 0 ? (
                <div className="empty-state empty-state--dashed" style={{ padding: '40px' }}>Your media library is empty. Upload files to use them across your courses.</div>
              ) : filteredAndSortedMedia.length === 0 ? (
                <div className="empty-state empty-state--dashed" style={{ padding: '40px' }}>No media items found matching your filters/search query.</div>
              ) : (
                <div className="media-library-grid">
                  {filteredAndSortedMedia.map((item) => {
                    const isImg = item.type.startsWith('image/');
                    const isAud = item.type.startsWith('audio/');
                    const isVid = item.type.startsWith('video/');
                    
                    const getSnippet = () => {
                      if (isImg) return `{"type": "image", "url": "${item.id}", "caption": "${item.name}"}`;
                      if (isAud) return `{"type": "audio-player", "title": "${item.name.split('.')[0]}", "description": "Audio resource", "url": "${item.id}"}`;
                      if (isVid) return `{"type": "video-player", "title": "${item.name.split('.')[0]}", "description": "Video resource", "url": "${item.id}"}`;
                      return `{"type": "file-download", "title": "${item.name.split('.')[0]}", "description": "Document resource", "url": "${item.id}"}`;
                    };

                    const handleCopy = (text, actionType) => {
                      navigator.clipboard.writeText(text);
                      setCopiedId(`${item.id}-${actionType}`);
                      setTimeout(() => setCopiedId(null), 2000);
                    };

                    return (
                      <div key={item.id} className="media-card">
                        <button 
                          className="media-card__delete" 
                          title="Delete from library"
                          onClick={() => deleteMediaItem(item.id)}
                        >
                          ✕
                        </button>
                        <div className="media-card__preview">
                          {isImg ? (
                            <img src={item.url} alt={item.name} />
                          ) : isAud ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '8px', padding: '0 12px', zIndex: 1 }}>
                              <span style={{ fontSize: '24px', opacity: 0.8 }}>🔊</span>
                              <audio src={item.url} controls style={{ width: '100%', height: '30px' }} />
                            </div>
                          ) : isVid ? (
                            <video src={item.url} controls style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000000', zIndex: 1 }} />
                          ) : (
                            <span className="media-card__preview-icon">📄</span>
                          )}
                          <span className="media-id-badge" style={{
                            position: 'absolute',
                            bottom: '6px',
                            right: '6px',
                            background: 'rgba(20, 18, 16, 0.72)',
                            backdropFilter: 'blur(4px)',
                            border: '1px solid rgba(255, 255, 255, 0.15)',
                            borderRadius: '3px',
                            padding: '1px 5px',
                            fontSize: '9.5px',
                            fontWeight: '700',
                            color: '#ffffff',
                            fontFamily: 'monospace',
                            letterSpacing: '0.5px',
                            zIndex: 2
                          }}>
                            ID: {item.id}
                          </span>
                        </div>
                        <div className="media-card__content">
                          <h4 className="media-card__title" title={item.name}>
                            <a href={item.url} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              {item.name} <span style={{ fontSize: '10px', opacity: 0.6 }}>↗</span>
                            </a>
                          </h4>
                          <div className="media-card__meta">
                            <span>{formatBytes(item.size)}</span>
                            <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                          </div>
                          
                          <div className="media-card__actions-grid">
                            <div className="media-card__actions-row">
                              <Button
                                variant="outline"
                                className="media-card__btn"
                                onClick={() => handleCopy(item.id, 'id')}
                              >
                                {copiedId === `${item.id}-id` ? '✓' : 'Copy ID'}
                              </Button>
                              <Button
                                variant="outline"
                                className="media-card__btn"
                                onClick={() => openReplaceModal(item)}
                              >
                                Replace
                              </Button>
                            </div>
                            <Button
                              variant="primary"
                              className="media-card__btn media-card__btn--full"
                              onClick={() => handleCopy(getSnippet(), 'sds')}
                            >
                              {copiedId === `${item.id}-sds` ? '✓ Copied!' : 'Copy JSON'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </StudioPanel>
          ) : activeNav === 'Discussions' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Community Discussions</h3>
              <p className="studio-panel__desc">Review and reply to recent threads across your courses.</p>
              <div className="discussion-list--studio">
                {loadingDiscussions ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading discussions...</div>
                ) : studioDiscussions.length === 0 ? (
                  <div className="empty-state empty-state--lg">No community discussions yet.</div>
                ) : (
                  studioDiscussions.map((disc, idx) => (
                    <div key={idx} className="studio-discussion-card">
                      <div className="studio-discussion-card__header">
                        <span className="studio-discussion-card__course">{disc.courseName}</span>
                        <span className="studio-discussion-card__time">{disc.age}</span>
                      </div>
                      <div className="studio-discussion-card__text">"{disc.text}"</div>
                      <div className="studio-discussion-card__footer">
                        <span>Started by <strong>{disc.author}</strong> · {disc.replies} responses</span>
                        <Button variant="ghost" size="sm" className="studio-discussion-card__reply" onClick={() => navigate(`/course/${courses.find(c => c.title === disc.courseName)?.id}?tab=discussion`)}>Quick Reply</Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </StudioPanel>
          ) : activeNav === 'Students' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Enrolled Students</h3>
              <p className="studio-panel__desc">Active students enrolled in your content programs.</p>
              <div className="empty-state empty-state--lg">No student data available.</div>
            </StudioPanel>
          ) : activeNav === 'Profile & Bio' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Profile & Biography</h3>
              <p className="studio-panel__desc">Modify the biographical cards displayed on your course detail pages.</p>
              
              <form onSubmit={handleSaveProfile} className="studio-form">
                <div className="studio-form__field">
                  <label>Display Name</label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    required
                  />
                </div>
                <div className="studio-form__field">
                  <label>Professional Title</label>
                  <input
                    type="text"
                    value={profileTitle}
                    onChange={(e) => setProfileTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="studio-form__field">
                  <label>Short Biography</label>
                  <textarea
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    required
                  />
                </div>
                <div className="studio-form__actions">
                  <Button variant="primary" type="submit">
                    {profileSaved ? '✓ Profile Saved!' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            </StudioPanel>
          ) : activeNav === 'Settings' ? (
            <StudioPanel>
              <h3 className="studio-panel__title">Creator Preferences & Settings</h3>
              <p className="studio-panel__desc">Control your notifications, billing accounts, and integration options.</p>
              
              <form onSubmit={handleSaveSettings} className="studio-form">
                <div className="studio-form__checkboxes">
                  <div className="studio-form__checkbox" onClick={() => setEmailEnrolled(!emailEnrolled)}>
                    <div className={`fo-box ${emailEnrolled ? 'checked' : ''}`}></div>
                    <span>Send email notifications on new student enrollments</span>
                  </div>
                  <div className="studio-form__checkbox" onClick={() => setEmailReplies(!emailReplies)}>
                    <div className={`fo-box ${emailReplies ? 'checked' : ''}`}></div>
                    <span>Send email notifications on new student discussion replies</span>
                  </div>
                  <div className="studio-form__checkbox" onClick={() => setWeeklyDigest(!weeklyDigest)}>
                    <div className={`fo-box ${weeklyDigest ? 'checked' : ''}`}></div>
                    <span>Send weekly earnings & analytics report summaries</span>
                  </div>
                  <div className="studio-form__checkbox" onClick={() => setCustomDomain(!customDomain)}>
                    <div className={`fo-box ${customDomain ? 'checked' : ''}`}></div>
                    <span>Enable custom domain integration support</span>
                  </div>
                </div>

                <div className="studio-form__actions studio-form__actions--bordered">
                  <Button variant="primary" type="submit">
                    {settingsSaved ? '✓ Settings Saved!' : 'Save Settings'}
                  </Button>
                </div>
              </form>
            </StudioPanel>
          ) : null}
        </main>
      </div>

      {/* Replace Media Modal */}
      {activeReplaceItem && (
        <div className="modal-overlay" onClick={() => setActiveReplaceItem(null)}>
          <div className="modal sds-modal-card sds-modal-card--mid" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header sds-modal-header">
              <h3 className="modal-title sds-modal-title">Replace Media (ID: {activeReplaceItem.id})</h3>
              <button className="modal-close-btn" onClick={() => setActiveReplaceItem(null)}>✕</button>
            </div>
            
            <p className="modal-desc sds-modal-desc" style={{ marginBottom: '16px' }}>
              Replacing: <strong>{activeReplaceItem.name}</strong>. The 4-digit ID remains the same.
            </p>

            <div className="media-replace-tabs">
              <button 
                className={`media-replace-tab ${replaceTab === 'file' ? 'active' : ''}`}
                onClick={() => setReplaceTab('file')}
              >
                Upload File
              </button>
              <button 
                className={`media-replace-tab ${replaceTab === 'url' ? 'active' : ''}`}
                onClick={() => setReplaceTab('url')}
              >
                Replace via URL
              </button>
            </div>

            <div className="modal-body sds-modal-body" style={{ marginTop: '16px' }}>
              {replaceTab === 'file' ? (
                <div style={{ position: 'relative' }}>
                  {replaceFileUploading && (
                    <div className="upload-progress-overlay" style={{ borderRadius: 'var(--radius-sm)' }}>
                      <span className="upload-progress-text">{replaceStatusText}</span>
                      <div className="upload-progress-bar">
                        <div className="upload-progress-fill" style={{ width: `${replaceUploadProgress}%` }}></div>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{replaceUploadProgress}%</span>
                    </div>
                  )}
                  
                  <input
                    type="file"
                    ref={replaceFileInputRef}
                    style={{ display: 'none' }}
                    onChange={handleReplaceFileUpload}
                    accept="*"
                  />
                  <div 
                    className="media-uploader"
                    style={{ padding: '24px', margin: 0 }}
                    onClick={() => replaceFileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('is-dragover'); }}
                    onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove('is-dragover'); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('is-dragover');
                      const file = e.dataTransfer?.files?.[0];
                      if (file) {
                        handleReplaceFileUpload({ target: { files: [file] } });
                      }
                    }}
                  >
                    <div className="media-uploader__icon" style={{ fontSize: '32px' }}>⇪</div>
                    <h4 className="media-uploader__title" style={{ fontSize: '13px' }}>Drag & Drop replacement file here, or click to browse</h4>
                    <p className="media-uploader__desc" style={{ fontSize: '11px' }}>Supports Images, Audio, Videos under 3 min, and Documents</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleReplaceUrl} className="modal-form" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="modal-field">
                    <label>Replacement URL</label>
                    <input
                      type="url"
                      className="media-settings-card__input"
                      placeholder="https://example.com/path/to/media.jpg"
                      value={replaceUrl}
                      onChange={(e) => {
                        setReplaceUrl(e.target.value);
                        if (!replaceName) {
                          const parts = e.target.value.split('/');
                          const fname = parts[parts.length - 1];
                          if (fname) setReplaceName(fname);
                        }
                      }}
                      required
                    />
                  </div>
                  
                  <div className="modal-field">
                    <label>Display Name</label>
                    <input
                      type="text"
                      className="media-settings-card__input"
                      placeholder="e.g. diagram_v2.png"
                      value={replaceName}
                      onChange={(e) => setReplaceName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="modal-field">
                    <label>Asset Type</label>
                    <select
                      className="media-settings-card__input"
                      value={replaceType}
                      onChange={(e) => setReplaceType(e.target.value)}
                      style={{ background: '#fff' }}
                    >
                      <option value="image/png">Image (PNG)</option>
                      <option value="image/jpeg">Image (JPEG)</option>
                      <option value="image/gif">Image (GIF)</option>
                      <option value="image/svg+xml">Image (SVG)</option>
                      <option value="audio/mpeg">Audio (MP3)</option>
                      <option value="audio/wav">Audio (WAV)</option>
                      <option value="video/mp4">Video (MP4)</option>
                      <option value="video/quicktime">Video (MOV)</option>
                      <option value="application/pdf">Document (PDF)</option>
                      <option value="application/octet-stream">Other File / Binary</option>
                    </select>
                  </div>

                  <Button variant="primary" type="submit" style={{ marginTop: '8px' }}>
                    Confirm URL Replacement
                  </Button>
                </form>
              )}
            </div>
            
            <div className="modal-footer sds-modal-footer">
              <Button variant="outline" onClick={() => setActiveReplaceItem(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
