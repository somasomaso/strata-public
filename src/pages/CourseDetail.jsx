import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useCourseContext } from '../context/CourseContext';
import { useProgress } from '../context/ProgressContext';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../utils/supabase';

// Helper for formatting time age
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

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { courses, isPro, upgradeToPro } = useCourseContext();
  const { isEnrolled } = useProgress();
  const { user } = useAuth();
  
  const course = courses.find(c => c.id === id);
  const creator = useMemo(() => {
    if (!course) return null;
    return {
      name: course.creator_name || 'Unknown',
      initials: course.creator_initials || '??',
      bio: course.creator_bio || '',
      specialty: course.creator_specialty || '',
      courses: course.creator_courses || 0,
      students: course.creator_students || 0,
    };
  }, [course]);
  
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedChapters, setExpandedChapters] = useState({});
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [expandedThreadId, setExpandedThreadId] = useState(null);
  const [showNewThreadForm, setShowNewThreadForm] = useState(false);
  const [discussions, setDiscussions] = useState([]);
  const [loadingDiscussions, setLoadingDiscussions] = useState(false);

  // Controlled discussion form states
  const [threadTitle, setThreadTitle] = useState('');
  const [threadDesc, setThreadDesc] = useState('');
  const [replyTexts, setReplyTexts] = useState({});

  const fetchDiscussions = useCallback(async () => {
    setLoadingDiscussions(true);
    const { data, error } = await supabase
      .from('course_discussions')
      .select(`
        id,
        parent_id,
        title,
        content,
        created_at,
        user_id,
        profiles (
          display_name,
          role
        )
      `)
      .eq('course_id', id);

    if (error) {
      console.error('Error fetching discussions:', error);
    } else if (data) {
      const parentComments = data.filter(c => !c.parent_id);
      
      const mapped = parentComments.map(t => {
        const replies = data.filter(r => r.parent_id === t.id);
        replies.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

        const authorName = t.profiles?.display_name || 'Learner';
        const authorRole = t.profiles?.role || 'learner';
        const authorLabel = authorRole === 'creator' ? ' (Creator)' : authorRole === 'admin' ? ' (Admin)' : '';

        return {
          id: t.id,
          author: `${authorName}${authorLabel}`,
          text: t.title,
          age: formatAge(t.created_at),
          replies: replies.length,
          repliesList: [
            {
              author: `${authorName}${authorLabel}`,
              text: t.content,
              age: formatAge(t.created_at)
            },
            ...replies.map(r => {
              const rName = r.profiles?.display_name || 'Learner';
              const rRole = r.profiles?.role || 'learner';
              const rLabel = rRole === 'creator' ? ' (Creator)' : rRole === 'admin' ? ' (Admin)' : '';
              return {
                author: `${rName}${rLabel}`,
                text: r.content,
                age: formatAge(r.created_at)
              };
            })
          ],
          created_at: t.created_at
        };
      });
      // Sort newest threads first by created_at descending
      mapped.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setDiscussions(mapped);
    }
    setLoadingDiscussions(false);
  }, [id]);

  useEffect(() => {
    if (activeTab === 'discussion') {
      fetchDiscussions(); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [activeTab, fetchDiscussions]);

  const toggleChapter = (chId) => {
    setExpandedChapters(prev => ({ ...prev, [chId]: !prev[chId] }));
  };

  const handleThreadClick = (threadId) => {
    setExpandedThreadId(prev => prev === threadId ? null : threadId);
  };

  const handleCreateThread = useCallback(async (e) => {
    e.preventDefault();
    if (!user) return;
    
    const title = threadTitle.trim();
    const desc = threadDesc.trim();
    if (!title || !desc) return;
    
    const { error } = await supabase
      .from('course_discussions')
      .insert({
        course_id: id,
        user_id: user.uid,
        title: title,
        content: desc
      });

    if (error) {
      console.error('Error creating thread:', error);
      alert('Failed to post thread: ' + error.message);
    } else {
      setThreadTitle('');
      setThreadDesc('');
      fetchDiscussions();
      setShowNewThreadForm(false);
    }
  }, [id, user, threadTitle, threadDesc, fetchDiscussions]);

  const handleAddReply = useCallback(async (e, threadId) => {
    e.preventDefault();
    const text = (replyTexts[threadId] || '').trim();
    if (!text || !user) return;
    
    const { error } = await supabase
      .from('course_discussions')
      .insert({
        course_id: id,
        user_id: user.uid,
        parent_id: threadId,
        content: text
      });

    if (error) {
      console.error('Error posting reply:', error);
      alert('Failed to post reply: ' + error.message);
    } else {
      setReplyTexts(prev => ({ ...prev, [threadId]: '' }));
      fetchDiscussions();
    }
  }, [id, user, replyTexts, fetchDiscussions]);

  const firstUnlockedChapterId = useMemo(() => {
    if (!course?.curriculum) return null;
    for (const mod of course.curriculum) {
      for (const item of (mod.items || [])) {
        if (isPro || !item.locked) return item.id;
        if (item.subItems) {
          for (const sub of item.subItems) {
            if (isPro || !sub.locked) return sub.id;
          }
        }
      }
    }
    return null;
  }, [course, isPro]);

  if (!course) {
    return (
      <div className="screen active course-detail-page-screen">
        <div className="not-found-page">
          <h2>Course not found</h2>
          <p>The course you're looking for doesn't exist.</p>
          <Button variant="primary" onClick={() => navigate('/explore')}>
            ← Browse courses
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen active course-detail-page-screen" style={{ position: 'relative', overflowX: 'hidden' }}>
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

      <div className="course-header" style={{ position: 'relative' }}>
        <div className="corner-bracket top-left"></div>
        <div className="corner-bracket top-right"></div>
        <div className="corner-bracket bottom-left"></div>
        <div className="corner-bracket bottom-right"></div>
        <div className="breadcrumb">
          <Link to="/explore">Explore</Link><span>/</span>
          <Link to={`/explore?q=${encodeURIComponent(course.tag)}`}>{course.tag}</Link><span>/</span>
          {course.title}
        </div>
 
        <div className="course-header-grid">
          <div>
            <div className="ch-tag">{course.tag}</div>
            <h1 className="ch-title">{course.title.includes(':') ? (
              <>
                {course.title.split(':')[0]}<br />
                {course.title.split(':')[1]?.trim()}
              </>
            ) : course.title}</h1>
            <p className="ch-desc">{course.description}</p>
            <div className="course-meta-row">
              <div className="cmi"><span>By</span><strong>{creator?.name}</strong></div>
              <div className="cmi"><strong>{course.modules || 0}</strong>&nbsp;modules</div>
              <div className="cmi"><strong>{course.total_chapters || course.totalChapters || 0}</strong>&nbsp;chapters</div>
              <div className="cmi"><strong>~{course.hours || 0}</strong>&nbsp;hours</div>
              <div className="cmi"><strong>{course.enrolled || 0}</strong>&nbsp;enrolled</div>
              <Badge variant="default">{course.level}</Badge>
            </div>
          </div>
 
          <div className="cta-card" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="cta-price">Free <sub>to start</sub></div>
            <Button
              variant="primary"
              fullWidth
              size="lg"
              id={`enroll-btn-${course.id}`}
              onClick={() => navigate(`/learn/${course.id}`)}
            >
              {isEnrolled(course.id) ? 'Resume Course →' : 'Enroll now →'}
            </Button>
            
            {!isPro ? (
              <div
                className="cta-guarantee"
                style={{ cursor: 'pointer', color: 'var(--accent)', textDecoration: 'underline', fontWeight: 600, marginTop: '10px', textAlign: 'center', fontSize: '11px' }}
                onClick={() => setShowCheckoutModal(true)}
                id="pro-upgrade-link"
              >
                Unlock all chapters with a Pro plan.
              </div>
            ) : (
              <div
                className="cta-guarantee"
                style={{ color: 'var(--success)', fontWeight: 600, marginTop: '10px', textAlign: 'center', fontSize: '11px' }}
              >
                ✓ Pro plan active — all chapters unlocked!
              </div>
            )}

            <div className="cta-divider"></div>
            <div className="cta-module-list">
              {course.curriculum.map((mod, i) => (
                <div className="cta-mod" key={mod.id}>
                  <div className="cta-mod-num">{i + 1}</div>
                  {mod.title}
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              fullWidth
              size="sm"
              style={{ marginTop: '10px' }}
              onClick={() => navigate(`/learn/${course.id}${firstUnlockedChapterId ? `?ch=${firstUnlockedChapterId}` : ''}`)}
            >
              Preview first chapter →
            </Button>
          </div>
        </div>
      </div>
 
      <div className="course-body">
        <div className="tab-bar">
          {['overview', 'curriculum', 'creator', 'discussion'].map(tab => (
            <div
              key={tab}
              id={`tab-${tab}`}
              className={`tab-item ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </div>
          ))}
        </div>
 
        {activeTab === 'overview' && (
          <div className="tab-panel active">
            <div className="section-label" style={{ marginBottom: '12px' }}>What you will learn</div>
            {(!course.learningPoints || course.learningPoints.length === 0) ? (
              <div style={{ padding: '24px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)', fontSize: '13px' }}>
                No learning points listed yet.
              </div>
            ) : (
              <div className="learn-grid">
                {course.learningPoints.map((pt, i) => (
                  <div className="learn-item" key={i}>{pt}</div>
                ))}
              </div>
            )}
          </div>
        )}
 
        {activeTab === 'curriculum' && (
          <div className="tab-panel active">
            <div className="section-label" style={{ marginBottom: '14px' }}>Curriculum</div>
            {(!course.curriculum || course.curriculum.length === 0) ? (
              <div style={{ padding: '24px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)', fontSize: '13px' }}>
                No curriculum added yet.
              </div>
            ) : (
              course.curriculum.map(mod => (
                <div className="curriculum-module" key={mod.id}>
                  <div className="cm-header">
                    <div className="cm-header-left">
                      <span className="cm-num">{mod.num}</span>
                      <span className="cm-title">{mod.title}</span>
                    </div>
                    <div className="cm-meta">
                      <span>{mod.chapters} chapters</span>
                      <span>{mod.hours}</span>
                    </div>
                  </div>
                  {(mod.items || []).map(item => {
                    const isLocked = !isPro && item.locked;
                    return (
                      <React.Fragment key={item.id}>
                        {(item.subItems && item.subItems.length > 0) ? (
                          <div
                            className="chapter-row"
                            style={{ fontWeight: 600 }}
                            id={`chapter-row-${item.id}`}
                            onClick={() => toggleChapter(item.id)}
                          >
                            <div className="ch-icon">{expandedChapters[item.id] ? '▼' : '▶'}</div>
                            {item.title}
                            <span className="ch-dur">{item.duration}</span>
                          </div>
                        ) : (
                          <div
                            className={`chapter-row ${isLocked ? 'locked' : ''}`}
                            id={`chapter-row-${item.id}`}
                            onClick={() => !isLocked && navigate(`/learn/${course.id}?ch=${item.id}`)}
                          >
                            <div className="ch-icon">{isLocked ? '🔒' : '▶'}</div>
                            {item.title}
                            <span className="ch-dur">{item.duration}</span>
                          </div>
                        )}
                        {(item.subItems && item.subItems.length > 0) && expandedChapters[item.id] && item.subItems.map(sub => {
                          const isSubLocked = !isPro && sub.locked;
                          return (
                            <div
                              key={sub.id}
                              className={`sub-chapter-row ${isSubLocked ? 'locked' : ''}`}
                              id={`sub-chapter-row-${sub.id}`}
                              onClick={() => !isSubLocked && navigate(`/learn/${course.id}?ch=${sub.id}`)}
                            >
                              <div className="ch-icon">{isSubLocked ? '🔒' : '▶'}</div>
                              {sub.title}
                              <span className="ch-dur">{sub.duration}</span>
                            </div>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
 
        {activeTab === 'creator' && creator && (
          <div className="tab-panel active">
            <div className="section-label" style={{ marginBottom: '16px' }}>About the creator</div>
            <div className="creator-profile-card" style={{ position: 'relative' }}>
              <div className="corner-bracket top-left"></div>
              <div className="corner-bracket top-right"></div>
              <div className="corner-bracket bottom-left"></div>
              <div className="corner-bracket bottom-right"></div>
              <div className="creator-profile-card__avatar">{creator.initials}</div>
              <div className="creator-profile-card__body">
                <div className="creator-profile-card__name">{creator.name}</div>
                <div className="creator-profile-card__meta">{creator.courses} courses · {creator.students} students · {creator.specialty}</div>
                <p className="creator-profile-card__bio">{creator.bio}</p>
              </div>
            </div>
          </div>
        )}
 
        {activeTab === 'discussion' && (
          <div className="tab-panel active">
            <div className="section-label" style={{ marginBottom: '16px' }}>Discussion — {discussions.length} threads</div>
            {loadingDiscussions ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading discussions...</div>
            ) : discussions.length === 0 ? (
              <div className="empty-state">No discussions yet. Be the first to start one!</div>
            ) : (
              <div className="discussion-list">
                {discussions.map((thread, i) => (
                  <div
                    key={thread.id || i}
                    id={`discussion-thread-${i}`}
                    className="discussion-item"
                  >
                    <div
                      className="discussion-item__title"
                      onClick={() => handleThreadClick(thread.id)}
                    >
                      {thread.text}
                    </div>
                    <div className="discussion-item__meta">
                      Posted by <strong>{thread.author}</strong> · {thread.replies} replies · {thread.age}
                    </div>

                    {expandedThreadId === thread.id && (
                      <div className="thread-replies-box">
                        <div className="thread-replies-list">
                          {(thread.repliesList || []).map((reply, ri) => (
                            <div key={ri} className="thread-reply">
                              <div className="thread-reply__author">
                                {reply.author} <span className="thread-reply__time">· {reply.age || 'Just now'}</span>
                              </div>
                              <div className="thread-reply__text">{reply.text}</div>
                            </div>
                          ))}
                        </div>
                        
                        {/* Reply input */}
                        <form onSubmit={(e) => handleAddReply(e, thread.id)} className="thread-reply-form">
                          <input
                            type="text"
                            placeholder="Write a reply..."
                            className="reply-input"
                            value={replyTexts[thread.id] || ''}
                            onChange={e => setReplyTexts(prev => ({ ...prev, [thread.id]: e.target.value }))}
                            required
                          />
                          <Button variant="primary" size="sm" type="submit">Reply</Button>
                        </form>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {showNewThreadForm ? (
              <form onSubmit={handleCreateThread} className="new-thread-form">
                <div className="new-thread-form__title">Start a New Thread</div>
                <div className="new-thread-form__fields">
                  <input
                    type="text"
                    placeholder="Topic/Question Title"
                    className="thread-title-input"
                    value={threadTitle}
                    onChange={e => setThreadTitle(e.target.value)}
                    required
                  />
                  <textarea
                    placeholder="Describe your question or thoughts in detail..."
                    className="thread-desc-input"
                    value={threadDesc}
                    onChange={e => setThreadDesc(e.target.value)}
                    required
                  ></textarea>
                  <div className="new-thread-form__actions">
                    <Button variant="ghost" size="sm" type="button" onClick={() => setShowNewThreadForm(false)}>Cancel</Button>
                    <Button variant="primary" size="sm" type="submit">Post Thread</Button>
                  </div>
                </div>
              </form>
            ) : (
              <Button
                variant="outline"
                size="sm"
                style={{ marginTop: '16px' }}
                id="new-thread-btn"
                onClick={() => setShowNewThreadForm(true)}
              >
                + Start a new thread
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="modal-overlay" onClick={() => setShowCheckoutModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Upgrade to Pro</h3>
              <span className="modal-close" onClick={() => setShowCheckoutModal(false)}>x</span>
            </div>
            <p className="modal-desc">
              Get instant lifetime access to all locked modules, chapters, and sub-chapters in <strong>{course.title}</strong> and all other Strata courses.
            </p>
            <div className="modal-price-row">
              <span>Strata Pro Lifetime Access</span>
              <span>$49.00</span>
            </div>
            
            {/* Sandbox Notice (No card fields) */}
            <div className="modal-price-row" style={{ marginTop: '20px', padding: '16px', backgroundColor: 'rgba(59, 130, 246, 0.08)', border: '1px dashed rgba(59, 130, 246, 0.3)', borderRadius: '6px', textAlign: 'center', display: 'block', marginBottom: '20px' }}>
              <div style={{ fontWeight: 700, color: 'var(--accent)', fontSize: '13px', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sandbox Environment</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: '1.5' }}>
                No credit cards are processed here. Click complete checkout to instantly activate lifetime Pro access for free in this simulation.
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
    </div>
  );
}
