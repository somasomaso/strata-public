import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCourseContext } from '../context/CourseContext';
import { supabase } from '../utils/supabase';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { courses, deleteCourse, setCourses } = useCourseContext();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const isAdmin = user?.role === 'admin';

  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/', { replace: true });
    }
  }, [isAdmin, navigate]);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, email, role, is_pro, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching profiles:', error);
      setActionError('Error fetching profiles: ' + error.message);
    } else if (data) {
      setUsersList(data);
    }
    setLoadingUsers(false);
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'users') {
      const timer = setTimeout(() => {
        fetchUsers();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeTab, fetchUsers]);

  const handleUpdateUserRole = async (userId, newRole) => {
    if (!isAdmin) return;
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) {
      setActionError('Failed to update role: ' + error.message);
    } else {
      setActionError(null);
      fetchUsers();
    }
  };

  const handleToggleProStatus = async (userId, currentProStatus) => {
    if (!isAdmin) return;
    const { error } = await supabase
      .from('profiles')
      .update({ is_pro: !currentProStatus, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) {
      setActionError('Failed to update Pro status: ' + error.message);
    } else {
      setActionError(null);
      fetchUsers();
    }
  };

  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return usersList;
    const q = userSearchQuery.toLowerCase();
    return usersList.filter(u =>
      (u.display_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  }, [usersList, userSearchQuery]);

  const stats = useMemo(() => ({
    totalCourses: courses.length,
    published: courses.filter(c => c.status === 'published').length,
    drafts: courses.filter(c => c.status === 'draft').length,
    review: courses.filter(c => c.status === 'review').length,
    totalCreators: new Set(courses.map(c => c.creator_id)).size,
    totalEnrolled: courses.reduce((sum, c) => sum + (c.enrolled || 0), 0),
  }), [courses]);

  const filteredCourses = useMemo(() => {
    if (!searchQuery.trim()) return courses;
    const q = searchQuery.toLowerCase();
    return courses.filter(c =>
      (c.title || '').toLowerCase().includes(q) ||
      (c.creator_name || '').toLowerCase().includes(q) ||
      (c.category || '').toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);



  const handleDeleteCourse = async (courseId) => {
    if (!isAdmin) return;
    await deleteCourse(courseId);
    setShowDeleteConfirm(null);
  };

  const handleToggleStatus = async (course) => {
    if (!isAdmin) return;
    const newStatus = course.status === 'published' ? 'draft' : 'published';
    const now = new Date().toISOString();
    
    // Optimistically update local state first
    setCourses(prev => prev.map(c => c.id === course.id ? { ...c, status: newStatus, lastUpdated: now } : c));
    
    const { error } = await supabase
      .from('courses')
      .update({ status: newStatus, last_updated: now, updated_at: now })
      .eq('id', course.id);
      
    if (error) {
      console.error('Failed to update status:', error);
      // Revert if database save fails
      setCourses(prev => prev.map(c => c.id === course.id ? { ...c, status: course.status, lastUpdated: course.lastUpdated } : c));
      setActionError('Failed to update course status: ' + error.message);
    } else {
      setActionError(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="screen active admin-page-screen" style={{ padding: '80px 52px', textAlign: 'center' }}>
        <h2>Access Denied</h2>
        <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>
          You need admin privileges to view this page.
        </p>
        <Button variant="primary" style={{ marginTop: '20px' }} onClick={() => navigate('/')}>
          ← Go Home
        </Button>
      </div>
    );
  }

  return (
    <div className="screen active admin-page-screen" style={{ position: 'relative', overflowX: 'hidden' }}>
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

      <div style={{ padding: '32px 52px', background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(217, 213, 206, 0.7)', position: 'relative', zIndex: 2 }}>
        <div className="corner-bracket top-left"></div>
        <div className="corner-bracket top-right"></div>
        <div className="corner-bracket bottom-left"></div>
        <div className="corner-bracket bottom-right"></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div className="section-label" style={{ marginBottom: '4px' }}>Administration</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 600, letterSpacing: '-0.5px' }}>
              Admin Dashboard
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
              Manage all courses, users, and platform settings
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Badge variant="red">Admin</Badge>
            <Button variant="ghost" size="sm" onClick={() => navigate('/')}>← Back to Site</Button>
          </div>
        </div>
      </div>

      <div style={{ padding: '24px 52px', position: 'relative', zIndex: 2 }}>
        {actionError && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fee2e2',
            color: '#b91c1c',
            padding: '12px 16px',
            marginBottom: '20px',
            borderRadius: '6px',
            fontSize: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>{actionError}</span>
            <button 
              onClick={() => setActionError(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#b91c1c',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '16px'
              }}
            >
              ✕
            </button>
          </div>
        )}

        <div className="stats-row" style={{ margin: '0 0 24px 0' }}>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">Total Courses</div>
            <div className="sc-value">{stats.totalCourses}</div>
          </div>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">Published</div>
            <div className="sc-value" style={{ color: 'var(--success)' }}>{stats.published}</div>
          </div>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">Drafts</div>
            <div className="sc-value" style={{ color: 'var(--warning)' }}>{stats.drafts}</div>
          </div>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">In Review</div>
            <div className="sc-value" style={{ color: 'var(--accent)' }}>{stats.review}</div>
          </div>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">Creators</div>
            <div className="sc-value">{stats.totalCreators}</div>
          </div>
          <div className="stat-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="sc-label">Total Enrolled</div>
            <div className="sc-value">{stats.totalEnrolled.toLocaleString()}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          {['overview', 'courses', 'users'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                background: activeTab === tab ? 'var(--text)' : 'var(--surface)',
                color: activeTab === tab ? 'white' : 'var(--text-muted)',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>Quick Actions</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
              <div
                onClick={() => navigate('/editor/new')}
                style={{ padding: '20px', border: '1px solid rgba(217, 213, 206, 0.7)', background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', cursor: 'pointer', position: 'relative' }}
              >
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>+</div>
                <div style={{ fontWeight: 600, fontSize: '14px' }}>Create Course</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Add a new course to the platform</div>
              </div>
              <div
                onClick={() => setActiveTab('courses')}
                style={{ padding: '20px', border: '1px solid rgba(217, 213, 206, 0.7)', background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', cursor: 'pointer', position: 'relative' }}
              >
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>📖</div>
                <div style={{ fontWeight: 600, fontSize: '14px' }}>Manage Courses</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Edit, publish, or delete any course</div>
              </div>
              <div
                onClick={() => setActiveTab('users')}
                style={{ padding: '20px', border: '1px solid rgba(217, 213, 206, 0.7)', background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', cursor: 'pointer', position: 'relative' }}
              >
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>👥</div>
                <div style={{ fontWeight: 600, fontSize: '14px' }}>Manage Users</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>View and manage all users</div>
              </div>
            </div>

            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>Recent Courses</h3>
            <div className="table-wrap" style={{ position: 'relative' }}>
              <div className="corner-bracket top-left"></div>
              <div className="corner-bracket top-right"></div>
              <div className="corner-bracket bottom-left"></div>
              <div className="corner-bracket bottom-right"></div>
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Creator</th>
                    <th>Status</th>
                    <th>Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.slice(0, 5).map(course => (
                    <tr key={course.id}>
                      <td>
                        <div className="t-course-name">{course.title || 'Untitled'}</div>
                        <div className="t-course-meta">{course.category || 'Uncategorized'}</div>
                      </td>
                      <td>{course.creator_name || 'Unknown'}</td>
                      <td>
                        <span className={`status ${course.status || 'draft'}`}>
                          {course.status || 'draft'}
                        </span>
                      </td>
                      <td>{course.enrolled || 0}</td>
                      <td>
                        <div className="row-actions">
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/course/${course.id}`)}>View</Button>
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/editor/${course.id}`)}>Edit</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border)',
                  fontSize: '13px',
                  width: '300px',
                  background: 'var(--bg)'
                }}
              />
              <Button variant="primary" size="sm" onClick={() => navigate('/editor/new')}>+ New Course</Button>
            </div>

            <div className="table-wrap" style={{ position: 'relative' }}>
              <div className="corner-bracket top-left"></div>
              <div className="corner-bracket top-right"></div>
              <div className="corner-bracket bottom-left"></div>
              <div className="corner-bracket bottom-right"></div>
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Creator</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Enrolled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                        No courses found.
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map(course => (
                      <tr key={course.id}>
                        <td>
                          <div className="t-course-name">{course.title || 'Untitled'}</div>
                          <div className="t-course-meta">{course.modules || 0} modules · {course.total_chapters || course.totalChapters || 0} chapters</div>
                        </td>
                        <td>{course.creator_name || 'Unknown'}</td>
                        <td>{course.category || '—'}</td>
                        <td>
                          <span
                            className={`status ${course.status || 'draft'}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleToggleStatus(course)}
                            title="Click to toggle status"
                          >
                            {course.status || 'draft'}
                          </span>
                        </td>
                        <td>{course.enrolled || 0}</td>
                        <td>
                          <div className="row-actions">
                            <Button variant="ghost" size="sm" onClick={() => navigate(`/course/${course.id}`)}>View</Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(`/editor/${course.id}`)}>Edit</Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              style={{ color: 'var(--error)' }}
                              onClick={() => setShowDeleteConfirm(course.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="Search users..."
                value={userSearchQuery}
                onChange={e => setUserSearchQuery(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border)',
                  fontSize: '13px',
                  width: '300px',
                  background: 'var(--bg)'
                }}
              />
            </div>

            <div className="table-wrap" style={{ position: 'relative' }}>
              <div className="corner-bracket top-left"></div>
              <div className="corner-bracket top-right"></div>
              <div className="corner-bracket bottom-left"></div>
              <div className="corner-bracket bottom-right"></div>
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Pro Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                        Loading users...
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.display_name || 'Learner'}</div>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{u.email || '—'}</td>
                        <td>
                          <select
                            value={u.role}
                            onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                            style={{
                              padding: '4px 8px',
                              fontSize: '13px',
                              border: '1px solid var(--border)',
                              background: 'var(--surface)',
                              outline: 'none',
                              color: 'var(--text)'
                            }}
                          >
                            <option value="learner">Learner</option>
                            <option value="creator">Creator</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>
                          <span
                            className={`status ${u.is_pro ? 'published' : 'draft'}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleToggleProStatus(u.id, u.is_pro)}
                            title="Click to toggle Pro status"
                          >
                            {u.is_pro ? 'PRO' : 'FREE'}
                          </span>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                        </td>
                        <td>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate(`/explore?q=${encodeURIComponent(u.display_name || '')}`)}
                          >
                            View Activity
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showDeleteConfirm && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
        }}>
          <div style={{
            background: 'var(--white)',
            border: '1px solid var(--border)',
            padding: '32px',
            width: '400px',
          }}>
            <h3 style={{ marginBottom: '12px' }}>Delete Course?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '24px' }}>
              This action cannot be undone. The course and all its data will be permanently removed.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button variant="ghost" onClick={() => setShowDeleteConfirm(null)}>Cancel</Button>
              <Button variant="primary" style={{ background: 'var(--error)', borderColor: 'var(--error)' }} onClick={() => handleDeleteCourse(showDeleteConfirm)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
