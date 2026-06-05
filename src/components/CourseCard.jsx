import Badge from './ui/Badge';
import Button from './ui/Button';

const COURSE_INITIALS_MAP = {
  '1': 'ML',
  '2': 'WD',
  '3': 'PH',
  '4': 'DS',
  '5': 'CW',
  '6': 'FM'
};

const COURSE_GRADIENTS = {
  'Technology': 'linear-gradient(135deg, #1D4ED8 0%, #1e3a8a 50%, #0f172a 100%)',
  'Science': 'linear-gradient(135deg, #059669 0%, #064e3b 100%)',
  'Design': 'linear-gradient(135deg, #ec4899 0%, #701a75 100%)',
  'Business': 'linear-gradient(135deg, #d97706 0%, #78350f 100%)',
  'Mathematics': 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
  'Creative Writing': 'linear-gradient(135deg, #8b5cf6 0%, #4c1d95 100%)',
  'Photography': 'linear-gradient(135deg, #10b981 0%, #065f46 100%)',
  'Philosophy': 'linear-gradient(135deg, #6b7280 0%, #374151 100%)',
  'Languages': 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  'Finance': 'linear-gradient(135deg, #0d9488 0%, #115e59 100%)',
};

function getCourseInitials(id, title) {
  if (!id || !title) return '';
  return COURSE_INITIALS_MAP[id] || title.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function getCourseGradient(category) {
  return COURSE_GRADIENTS[category] || 'linear-gradient(135deg, #4b5563 0%, #1f2937 100%)';
}

export default function CourseCard({
  id,
  category,
  tag,
  title,
  desc,
  creator,
  modules,
  chapters,
  meta,
  level,
  coverPhoto,
  rightBadgeVariant,
  rightBadgeText,
  enrollCount,
  progressValue,
  view = 'grid',
  onClick
}) {

  const metaText = meta || `${modules || 0} modules · ${chapters || 0} chapters`;

  if (view === 'grid') {
    return (
      <div
        className="course-card"
        id={`grid-card-${id || 'custom'}`}
        onClick={onClick}
        style={{ cursor: onClick ? 'pointer' : undefined, position: 'relative' }}
      >
        <div className="corner-bracket top-left"></div>
        <div className="corner-bracket top-right"></div>
        <div className="corner-bracket bottom-left"></div>
        <div className="corner-bracket bottom-right"></div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div className="cc-tag" style={{ margin: 0 }}>{tag}</div>
            {rightBadgeText && (
              <Badge variant={rightBadgeVariant}>{rightBadgeText}</Badge>
            )}
          </div>
          <div className="cc-title" style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text)', marginBottom: '8px', lineHeight: '1.4' }}>
            {title}
          </div>
          <div className="cc-creator" style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
            By {creator}
          </div>
          {desc && (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {desc}
            </div>
          )}
        </div>

        <div>
          {progressValue !== undefined && progressValue > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                <span>Progress</span>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{progressValue}%</span>
              </div>
              <div className="progress-track" style={{ height: '4px' }}>
                <div className="progress-fill" style={{ width: `${progressValue}%`, height: '100%' }}></div>
              </div>
            </div>
          )}

          <div className="cc-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: '14px', marginTop: 'auto' }}>
            <div className="cc-meta">
              <span>{metaText}</span>
              <span>·</span>
              <span className="cc-level" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700 }}>{level}</span>
            </div>
            {enrollCount !== undefined && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{enrollCount} enrolled</span>
                <Button variant="outline" size="sm" id={`enroll-btn-${id || 'custom'}`} style={{ marginTop: '4px' }} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>Enroll</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="explore-card" id={`explore-card-${id || 'custom'}`} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined, position: 'relative' }}>
      <div className="corner-bracket top-left"></div>
      <div className="corner-bracket top-right"></div>
      <div className="corner-bracket bottom-left"></div>
      <div className="corner-bracket bottom-right"></div>
      <div className="ec-banner" style={{
        background: getCourseGradient(category),
        backgroundImage: coverPhoto ? `url(${coverPhoto})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        position: 'relative',
      }}>
        {!coverPhoto && (
          <>
            <div style={{ position: 'absolute', top: '10px', right: '10px', width: '40px', height: '40px', border: '1px solid rgba(255,255,255,0.12)', transform: 'rotate(20deg)' }}></div>
            <div className="ec-banner-initials">
              {getCourseInitials(id, title)}
            </div>
          </>
        )}
      </div>

      <div className="ec-body-wrap">
        <div className="ec-tag">{tag}</div>
        <div className="ec-title">{title}</div>
        <div className="ec-desc">{desc}</div>
        
        {progressValue !== undefined && progressValue > 0 && (
          <div style={{ margin: '0 0 12px 0', maxWidth: '300px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              <span>Progress</span>
              <span style={{ fontWeight: 600, color: 'var(--text)' }}>{progressValue}%</span>
            </div>
            <div className="progress-track" style={{ height: '4px' }}>
              <div className="progress-fill" style={{ width: `${progressValue}%`, height: '100%' }}></div>
            </div>
          </div>
        )}

        <div className="ec-footer">
          <span>{creator}</span><span>·</span>
          <span>{metaText}</span><span>·</span>
          <Badge variant="default">{level}</Badge>
        </div>
      </div>

      <div className="ec-right">
        {rightBadgeText && <Badge variant={rightBadgeVariant}>{rightBadgeText}</Badge>}
        <div>
          <div className="ec-count">{enrollCount} enrolled</div>
          <Button variant="outline" size="sm" id={`enroll-btn-${id || 'custom'}`} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>Enroll</Button>
        </div>
      </div>
    </div>
  );
}
