import { useState, useEffect, useMemo, useRef, memo, forwardRef, useImperativeHandle, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useCourseContext } from '../context/CourseContext';
import { useProgress } from '../context/ProgressContext';
import { useAuth } from '../hooks/useAuth';
import DocumentRenderer from '../components/DocumentRenderer';
import ErrorBoundary from '../components/ErrorBoundary';
import { compileSdsMarkdown, renderMathInElement } from '../utils/sdsParser';
import { hasChapterContent } from '../utils/chapterStorage';

/**
 * RichTextRenderer compiles SDS Markdown (which contains custom highlights, color styles, 
 * size tags, and KaTeX math nodes) and renders them natively, invoking KaTeX on mount/update.
 */
function RichTextRenderer({ text, inline = false }) {
  const containerRef = useRef(null);
  const compiledHtml = useMemo(() => compileSdsMarkdown(text), [text]);

  useEffect(() => {
    if (containerRef.current) {
      renderMathInElement(containerRef.current);
    }
  }, [compiledHtml]);

  if (inline) {
    return (
      <span 
        ref={containerRef} 
        className="sds-rich-text inline-rich-text" 
        style={{ display: 'inline-block' }}
        dangerouslySetInnerHTML={{ __html: compiledHtml }} 
      />
    );
  }

  return (
    <div 
      ref={containerRef} 
      className="sds-rich-text" 
      dangerouslySetInnerHTML={{ __html: compiledHtml }} 
    />
  );
}


// â”€â”€â”€ Protocol version â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const STRATA_VERSION = '2.0';

// â”€â”€â”€ Star rating display component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function StarRating({ stars = 0, size = 10 }) {
  return (
    <span className="chapter-stars" aria-label={`${stars} star${stars !== 1 ? 's' : ''}`}>
      {[1, 2, 3].map(n => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" fill={n <= stars ? '#F59E0B' : 'none'}
          stroke={n <= stars ? '#F59E0B' : '#CBD5E1'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  );
}



// â”€â”€â”€ StatusIcon component for modern vector shapes in navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function StatusIcon({ type, className = '' }) {
  if (type === 'locked') {
    return (
      <svg className={`svg-icon ${className}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }
  if (type === 'completed') {
    return (
      <svg className={`svg-icon ${className}`} width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (type === 'active') {
    return (
      <svg className={`svg-icon ${className}`} width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
      </svg>
    );
  }
  if (type === 'expanded') {
    return (
      <svg className={`svg-icon ${className}`} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <polyline points="6 9 12 15 18 9" />
      </svg>
    );
  }
  if (type === 'collapsed') {
    return (
      <svg className={`svg-icon ${className}`} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <polyline points="9 18 15 12 9 6" />
      </svg>
    );
  }
  if (type === 'bookmark') {
    return (
      <svg className={`svg-icon ${className}`} width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" style={{ display: 'block' }}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );
  }
  if (type === 'bookmark-outline') {
    return (
      <svg className={`svg-icon ${className}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );
  }
  return null;
}

// â”€â”€â”€ Flatten curriculum into a linear list of navigable chapters â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function flattenChapters(curriculum) {
  const flat = [];
  if (!curriculum) return flat;
  for (const mod of curriculum) {
    for (const item of (mod.items || [])) {
      if (item.subItems && item.subItems.length > 0) {
        flat.push({ ...item, moduleTitle: mod.title, moduleNum: mod.num, isParent: true });
        for (const sub of item.subItems) {
          flat.push({ ...sub, moduleTitle: mod.title, moduleNum: mod.num, parentId: item.id });
        }
      } else {
        flat.push({ ...item, moduleTitle: mod.title, moduleNum: mod.num });
      }
    }
  }
  return flat;
}

// â”€â”€â”€ Build module groups for sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function buildSidebarModules(curriculum, completedIds, activeId, isPro) {
  if (!curriculum) return [];
  return curriculum.map(mod => ({
    ...mod,
    sidebarItems: (mod.items || []).flatMap(item => {
      const isLocked = !isPro && item.locked;
      if (item.subItems && item.subItems.length > 0) {
        const allSubsDone = item.subItems.every(sub => completedIds.has(sub.id));
        return [
          { ...item, isParent: true, done: allSubsDone, active: activeId === item.id, locked: isLocked },
          ...item.subItems.map(sub => {
            const isSubLocked = !isPro && sub.locked;
            return {
              ...sub, isSubChapter: true, parentId: item.id,
              done: completedIds.has(sub.id),
              active: activeId === sub.id,
              locked: isSubLocked
            };
          }),
        ];
      }
      return [{ ...item, done: completedIds.has(item.id), active: activeId === item.id, locked: isLocked }];
    }),
  }));
}

// â”€â”€â”€ HtmlIframe â€” renders uploaded HTML in a sandboxed iframe â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const HtmlIframe = memo(forwardRef(function HtmlIframe({ html, title, onMessage }, ref) {
  const iframeRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(600);

  useImperativeHandle(ref, () => ({
    sendMessage: (type, payload) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { source: 'strata-host', type, payload },
          'null'
        );
      }
    }
  }));

  const wrappedHtml = useMemo(() => {
    if (!html) return '';
    const parentOrigin = window.location.origin;
    const inject = `
<script>
  (function() {
    // â”€â”€ Strata Protocol v2.0 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    window.Strata = {
      active: true,
      version: '2.0',
      _listeners: [],

      // Core send
      sendMessage: function(type, payload) {
        window.parent.postMessage({
          source: 'strata-module',
          type: type,
          payload: payload || {}
        }, '${parentOrigin}');
      },

      // â”€â”€ Outbound API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      /** Mark chapter complete */
      complete: function(payload) {
        this.sendMessage('complete', payload || {});
      },
      /** Report a raw score */
      score: function(score, maxScore, payload) {
        this.sendMessage('score', {
          score: score,
          maxScore: maxScore || 100,
          ...(payload || {})
        });
      },
      /** Report XP earned (0..maxXp). Uses chapter maxXp from init if omitted. */
      xp: function(earned, max) {
        this.sendMessage('xp', {
          earned: earned,
          max: max !== undefined ? max : (this.context && this.context.maxXp ? this.context.maxXp : 100)
        });
      },
      /** Report a star rating 1-3 (Duolingo style) */
      stars: function(count) {
        this.sendMessage('stars', { count: Math.max(1, Math.min(3, Math.round(count))) });
      },
      /** Report step progress e.g. step 3 of 5 */
      progress: function(step, total) {
        this.sendMessage('progress', { step: step, total: total });
      },
      /** Report a module-level error */
      error: function(code, message) {
        this.sendMessage('error', { code: code || 'MODULE_ERROR', message: message || 'An error occurred.' });
      },
      /** Send a telemetry/analytics interaction event */
      track: function(action, target) {
        this.sendMessage('interaction', { action: action, target: target || '' });
      },
      /** Ask the host to send a hint back */
      requestHint: function() {
        this.sendMessage('requestHint', {});
      },
      /** Create a named bookmark on the current chapter */
      bookmark: function(label) {
        this.sendMessage('bookmark', { label: label || 'Bookmark' });
      },
      /** Send a diagnostic log */
      log: function(message, type) {
        this.sendMessage('log', {
          message: message,
          type: type || 'info'
        });
      },

      // â”€â”€ Inbound listener â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      onMessage: function(callback) {
        if (typeof callback === 'function') {
          this._listeners.push(callback);
        }
      },

      // â”€â”€ Internal context (hydrated from init) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      context: {},

      _init: function() {
        var self = this;
        window.addEventListener('message', function(e) {
          if (e.data && e.data.source === 'strata-host') {
            // Hydrate context on init
            if (e.data.type === 'init') {
              self.context = e.data.payload || {};
            }
            self._listeners.forEach(function(cb) {
              try {
                cb(e.data.type, e.data.payload);
              } catch(err) {
                console.error('[Strata] Error in message handler:', err);
              }
            });
          }
        });
        this.sendMessage('ready', { moduleVersion: '2.0' });
      }
    };
    window.Strata._init();

    // â”€â”€ Auto height adjustment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    function initHeightAdjustment() {
      var lastHeight = 0;
      function sendHeight() {
        var newHeight = document.documentElement.scrollHeight;
        if (newHeight !== lastHeight) {
          lastHeight = newHeight;
          window.parent.postMessage({ source: 'strata-module', type: 'iframeHeight', height: newHeight }, '${parentOrigin}');
        }
      }
      window.addEventListener('resize', sendHeight);
      if (document.body) {
        var mo = new MutationObserver(sendHeight);
        mo.observe(document.body, { childList: true, subtree: true, attributes: true });
      }
      sendHeight();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initHeightAdjustment);
    } else {
      initHeightAdjustment();
    }
  })();
</script>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    font-family: 'Outfit', 'Inter', system-ui, -apple-system, sans-serif;
    font-size: 15px;
    line-height: 1.8;
    color: #1C1917;
    background: transparent;
  }
  h1, h2, h3, h4, h5, h6 {
    font-family: 'Outfit', 'Inter', system-ui, sans-serif;
    color: #1C1917;
    margin-top: 28px;
    margin-bottom: 12px;
    font-weight: 600;
    letter-spacing: -0.4px;
    line-height: 1.35;
  }
  h1 { font-size: 28px; border-bottom: 1px solid #E7E5E4; padding-bottom: 12px; }
  h2 { font-size: 22px; }
  h3 { font-size: 18px; }
  p {
    margin-bottom: 16px;
    color: #44403C;
  }
  img { max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
  pre, .code-block {
    background: #1C1917;
    color: #E7E3DB;
    padding: 18px 20px;
    font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
    font-size: 13.5px;
    line-height: 1.6;
    margin: 20px 0;
    border-left: 3px solid #6366F1;
    border-radius: 4px;
    overflow-x: auto;
  }
  code {
    font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
    font-size: 0.9em;
    background: rgba(20, 18, 16, 0.05);
    padding: 2px 5px;
    border-radius: 3px;
    color: #D97706;
  }
  pre code {
    background: transparent;
    padding: 0;
    border-radius: 0;
    font-size: inherit;
    color: inherit;
  }
  .callout {
    border-left: 3px solid #6366F1;
    background: rgba(99, 102, 241, 0.05);
    padding: 14px 18px;
    margin: 20px 0;
    font-size: 14px;
    color: #4338CA;
    line-height: 1.6;
    border-radius: 4px;
  }
  .callout strong { font-weight: 700; }
  ul, ol {
    margin-bottom: 16px;
    padding-left: 20px;
    color: #44403C;
  }
  li {
    margin-bottom: 6px;
  }
</style>`;

    if (html.includes('</head>')) {
      return html.replace('</head>', inject + '</head>');
    }
    return inject + html;
  }, [html]);

  useEffect(() => {
    const handler = (e) => {
      if (e.origin !== 'null' && e.origin !== window.location.origin) return;
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (!e.data || e.data.source !== 'strata-module') return;

      if (e.data.type === 'iframeHeight' && typeof e.data.height === 'number') {
        setIframeHeight(Math.max(e.data.height + 20, 100));
      } else if (onMessage) {
        onMessage(e.data.type, e.data.payload);
      }
    };
    window.addEventListener('message', handler);
    return () => {
      window.removeEventListener('message', handler);
    };
  }, [onMessage]);

  const srcDoc = wrappedHtml;

  return (
    <iframe
      ref={iframeRef}
      srcDoc={srcDoc}
      title={title}
      scrolling="no"
      sandbox="allow-scripts allow-forms allow-popups"
      style={{
        width: '100%',
        height: iframeHeight,
        border: 'none',
        display: 'block',
        background: 'transparent',
        flexShrink: 0,
        transition: 'height 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    />
  );
}));

const aiAgentPromptText = `You are a senior educational frontend developer. Write a single, self-contained, interactive HTML file to be used as a chapter module inside the "Strata" learning app.

IMPORTANT: We have created a comprehensive HTML Design Guide and Reference Template file. You MUST review and follow the styles, component structures, and code templates in "strata-design-guide.html" (downloadable from the Strata dashboard).

Please construct this module according to the following requirements:

1. READ DESIGN REFERENCE
- Read and adapt the exact styles, CSS variables, typography ('Outfit' headers, 'Inter' body, 'JetBrains Mono' code/logs), and interactive state styling (hover, selected, correct, wrong options) from the uploaded "strata-design-guide.html".
- Ensure the aesthetics represent a premium modern UI with rounded buttons (8px), modern cards (12px rounded, 1px border), clean spacing, and subtle micro-interactions.

2. HOST COMMUNICATION PROTOCOL
Replicate the window.Strata API communication protocols exactly:
- On window 'load', check if window.Strata exists and log initialization.
- Call window.Strata.complete() when the student successfully finishes the exercise.
- Call window.Strata.score(points, totalPoints) to report performance.
- Call window.Strata.log(message, type) for telemetry tracing (types: 'info', 'success', 'warning', 'error').
- Listen for parent host notifications via window.Strata.onMessage(callback) to handle triggers like "hint" or "reset".

3. BASELINE PATTERNS
Re-use the structured templates inside the design guide for:
- Checkpoints / Quizzes (Multiple Choice)
- Parameter Visualizers / Sims (Ranges & sliders)
- Code Sandboxes (Input editors with assertions & console outputs)

4. TASK TO IMPLEMENT:
[INSERT YOUR SPECIFIC CHAPTER EXERCISE OR QUIZ TOPIC HERE - e.g. 'Create a drag-and-drop neural network builder' or 'Create a backpropagation calculation quiz']

Ensure the file is self-contained, interactive, styled, contains zero placeholder texts, and provides instant visual feedback.`;

// â”€â”€â”€ QuizRenderer â€” renders a JSON-based quiz natively â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function QuizRenderer({ quizData, onComplete, onAdvance, onScore, onXp, onStars, maxXp, onLog }) {
  const [normalQuestionIndex, setNormalQuestionIndex] = useState(0);
  const [askedForHint, setAskedForHint] = useState({});
  const [isFinished, setIsFinished] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [questionResults, setQuestionResults] = useState({}); // Track correctness per question index
  const [autoAdvanceTimeLeft, setAutoAdvanceTimeLeft] = useState(null);
  
  // Computer-Based Testing (CBT) States
  const [savedAnswers, setSavedAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [showFeedbackState, setShowFeedbackState] = useState({});
  const [showReviewSummary, setShowReviewSummary] = useState(false);
  const [reviewAttemptMode, setReviewAttemptMode] = useState(false);
  const [reviewAttemptIndices, setReviewAttemptIndices] = useState([]);
  const [reviewAttemptActiveIndex, setReviewAttemptActiveIndex] = useState(0);

  // Timer State
  const [timeLeft, setTimeLeft] = useState(null);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);

  // Stable callback refs to prevent parent re-renders from resetting the quiz
  const onCompleteRef = useRef(onComplete);
  const onScoreRef = useRef(onScore);
  const onXpRef = useRef(onXp);
  const onStarsRef = useRef(onStars);
  const onLogRef = useRef(onLog);
  const onAdvanceRef = useRef(onAdvance);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onScoreRef.current = onScore;
    onXpRef.current = onXp;
    onStarsRef.current = onStars;
    onLogRef.current = onLog;
    onAdvanceRef.current = onAdvance;
  });

  const questions = useMemo(() => quizData?.questions || [], [quizData]);

  // Dynamic Score & Marking Helpers
  const getQuestionMarks = useCallback((q) => {
    if (!q) return 1.0;
    if (q.marks !== undefined && typeof q.marks === 'number') {
      return q.marks;
    }
    if (q.sectionId && Array.isArray(quizData?.sections)) {
      const sec = quizData.sections.find(s => s.id === q.sectionId);
      if (sec && sec.marksPerQuestion !== undefined && typeof sec.marksPerQuestion === 'number') {
        return sec.marksPerQuestion;
      }
    }
    return 1.0;
  }, [quizData]);

  const getQuestionPenalty = useCallback((q) => {
    if (!q) return 0.0;
    if (q.penalty !== undefined && typeof q.penalty === 'number') {
      return q.penalty;
    }
    if (q.sectionId && Array.isArray(quizData?.sections)) {
      const sec = quizData.sections.find(s => s.id === q.sectionId);
      if (sec && sec.penaltyPerWrong !== undefined && typeof sec.penaltyPerWrong === 'number') {
        return sec.penaltyPerWrong;
      }
    }
    if (quizData?.penaltyPerWrong !== undefined && typeof quizData.penaltyPerWrong === 'number') {
      return quizData.penaltyPerWrong;
    }
    if (quizData?.negativeMarking === true) {
      return 0.25;
    }
    return 0.0;
  }, [quizData]);

  const getQuestionHintPenalty = useCallback((q) => {
    if (!q) return 0.0;
    if (q.hintPenalty !== undefined && typeof q.hintPenalty === 'number') {
      return q.hintPenalty;
    }
    if (q.sectionId && Array.isArray(quizData?.sections)) {
      const sec = quizData.sections.find(s => s.id === q.sectionId);
      if (sec && sec.hintPenalty !== undefined && typeof sec.hintPenalty === 'number') {
        return sec.hintPenalty;
      }
    }
    if (quizData?.hintPenalty !== undefined && typeof quizData.hintPenalty === 'number') {
      return quizData.hintPenalty;
    }
    return 0.0;
  }, [quizData]);

  const maxPossibleScore = useMemo(() => {
    return questions.reduce((sum, q) => sum + getQuestionMarks(q), 0);
  }, [questions, getQuestionMarks]);

  const score = useMemo(() => {
    let total = 0;
    questions.forEach((q, idx) => {
      const saved = savedAnswers[idx];
      const isMarked = !!markedForReview[idx];
      if (showFeedbackState[idx] && saved !== undefined && saved !== null && !isMarked) {
        if (questionResults[idx]) {
          const baseMarks = getQuestionMarks(q);
          if (askedForHint[idx] === true) {
            const penaltyRate = getQuestionHintPenalty(q);
            total += baseMarks * (1 - penaltyRate);
          } else {
            total += baseMarks;
          }
        } else {
          total -= getQuestionPenalty(q);
        }
      }
    });
    return Math.max(0, Math.round(total * 100) / 100);
  }, [questions, showFeedbackState, questionResults, markedForReview, savedAnswers, getQuestionMarks, getQuestionPenalty, askedForHint, getQuestionHintPenalty]);

  const hasNegativeMarking = useMemo(() => {
    return questions.some(q => getQuestionPenalty(q) > 0);
  }, [questions, getQuestionPenalty]);

  const hasHintPenalty = useMemo(() => {
    return questions.some(q => getQuestionHintPenalty(q) > 0);
  }, [questions, getQuestionHintPenalty]);

  const sectionSummary = useMemo(() => {
    if (!Array.isArray(quizData?.sections)) return [];
    return quizData.sections.map(sec => {
      const qCount = questions.filter(q => q.sectionId === sec.id).length;
      return {
        ...sec,
        qCount
      };
    }).filter(s => s.qCount > 0);
  }, [quizData, questions]);

  const sectionsWithQuestions = useMemo(() => {
    const groups = [];
    const sourceIndices = reviewAttemptMode ? reviewAttemptIndices : questions.map((_, idx) => idx);
    
    if (sourceIndices.length === 0) return [];
    
    if (!Array.isArray(quizData?.sections) || quizData.sections.length === 0) {
      groups.push({
        id: 'default',
        title: 'Questions',
        indices: sourceIndices
      });
      return groups;
    }

    const activeSectionIds = new Set(quizData.sections.map(s => s.id));

    // Group active indices by section
    quizData.sections.forEach(sec => {
      const indices = sourceIndices.filter(idx => questions[idx]?.sectionId === sec.id);
      if (indices.length > 0) {
        groups.push({
          id: sec.id,
          title: sec.title,
          indices
        });
      }
    });

    // Capture uncategorized
    const uncategorizedIndices = sourceIndices.filter(idx => {
      const q = questions[idx];
      return !q?.sectionId || !activeSectionIds.has(q.sectionId);
    });
    if (uncategorizedIndices.length > 0) {
      groups.push({
        id: 'uncategorized',
        title: 'General Questions',
        indices: uncategorizedIndices
      });
    }

    return groups;
  }, [quizData, questions, reviewAttemptMode, reviewAttemptIndices]);

  const sectionStats = useMemo(() => {
    return sectionsWithQuestions.map(group => {
      const attempted = group.indices.filter(idx => savedAnswers[idx] !== undefined).length;
      const total = group.indices.length;
      return {
        title: group.title,
        attempted,
        total
      };
    });
  }, [sectionsWithQuestions, savedAnswers]);

  const submitFinalQuiz = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(false);
    setShowReviewSummary(false);
    setIsFinished(true);

    let finalScoreVal = 0;
    const finalQuestionResults = {};
    const finalShowFeedbackState = {};

    questions.forEach((q, idx) => {
      const saved = savedAnswers[idx];
      const qType = q.type || 'single-select';
      const isMarked = !!markedForReview[idx];
      let isCorrect = false;

      if (saved !== undefined && saved !== null) {
        if (qType === 'multi-select') {
          const correctIndices = q.correctIndices || [];
          isCorrect = 
            Array.isArray(saved) &&
            saved.length === correctIndices.length &&
            saved.every(val => correctIndices.includes(val));
        } else {
          isCorrect = saved === q.correctIndex;
        }
      }

      finalQuestionResults[idx] = isCorrect;
      finalShowFeedbackState[idx] = true;

      // Grade if attempted and not marked for review (or unconfirmed review items are ignored)
      if (saved !== undefined && saved !== null && !isMarked) {
        if (isCorrect) {
          const baseMarks = getQuestionMarks(q);
          if (askedForHint[idx] === true) {
            const penaltyRate = getQuestionHintPenalty(q);
            finalScoreVal += baseMarks * (1 - penaltyRate);
          } else {
            finalScoreVal += baseMarks;
          }
        } else {
          finalScoreVal -= getQuestionPenalty(q);
        }
      }
    });

    const finalScoreClamped = Math.max(0, Math.round(finalScoreVal * 100) / 100);

    setQuestionResults(finalQuestionResults);
    setShowFeedbackState(finalShowFeedbackState);

    const finalPct = maxPossibleScore > 0 ? (finalScoreClamped / maxPossibleScore) : 0;
    const finalStars = finalPct >= 0.9 ? 3 : finalPct >= 0.6 ? 2 : 1;

    if (finalPct >= 0.6) {
      setAutoAdvanceTimeLeft(5);
    } else {
      setAutoAdvanceTimeLeft(null);
    }

    onScoreRef.current?.(finalScoreClamped, maxPossibleScore);
    onXpRef.current?.(Math.round(finalPct * maxXp), maxXp);
    onStarsRef.current?.(finalStars);
    onCompleteRef.current?.();
    onLogRef.current?.(`Finished quiz with score ${finalScoreClamped}/${maxPossibleScore}`, 'success');
  }, [questions, savedAnswers, markedForReview, maxPossibleScore, maxXp, getQuestionMarks, getQuestionPenalty, askedForHint, getQuestionHintPenalty]);
  
  // Derived state to track current active question index based on CBT review mode
  const currentQuestionIndex = reviewAttemptMode ? reviewAttemptIndices[reviewAttemptActiveIndex] : normalQuestionIndex;
  
  const setCurrentQuestionIndex = (idx) => {
    if (reviewAttemptMode) {
      const subIdx = reviewAttemptIndices.indexOf(idx);
      if (subIdx !== -1) {
        setReviewAttemptActiveIndex(subIdx);
      }
    } else {
      setNormalQuestionIndex(idx);
    }
  };

  const currentQuestion = questions[currentQuestionIndex];
  
  // Default to 3 minutes (180 seconds) if timeLimit is not specified in the JSON file
  const timeLimit = typeof quizData?.timeLimit === 'number' ? quizData.timeLimit : 180;
  
  const type = currentQuestion?.type || 'single-select';
  const saved = savedAnswers[currentQuestionIndex];
  const selectedOption = type !== 'multi-select' && saved !== undefined ? saved : null;
  const selectedOptions = type === 'multi-select' && Array.isArray(saved) ? saved : [];
  const showFeedback = !!showFeedbackState[currentQuestionIndex];
  const showHint = !!askedForHint[currentQuestionIndex];

  const hasSelectedOption = type === 'multi-select' 
    ? selectedOptions.length > 0 
    : selectedOption !== null;

  useEffect(() => {
    let timer = null;
    if (autoAdvanceTimeLeft !== null && autoAdvanceTimeLeft > 0) {
      timer = setTimeout(() => {
        setAutoAdvanceTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (autoAdvanceTimeLeft === 0) {
      onAdvanceRef.current?.();
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [autoAdvanceTimeLeft]);

  // Initialize and Reset Quiz
  const initQuiz = useCallback(() => {
    setNormalQuestionIndex(0);
    setReviewAttemptActiveIndex(0);
    setReviewAttemptIndices([]);
    setReviewAttemptMode(false);
    setAskedForHint({});
    setIsFinished(false);
    setHasStarted(false);
    setQuestionResults({});
    setSavedAnswers({});
    setMarkedForReview({});
    setShowFeedbackState({});
    setShowReviewSummary(false);
    setAutoAdvanceTimeLeft(null);
    
    if (timeLimit) {
      setTimeLeft(timeLimit);
    } else {
      setTimeLeft(null);
    }
    
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(false);

    onLogRef.current?.(`Initialized quiz: ${quizData.title || 'Untitled'}`, 'info');
  }, [quizData, timeLimit]);

  const handleEnterReviewAttemptMode = () => {
    const indices = questions.map((_, idx) => idx).filter(idx => savedAnswers[idx] === undefined || markedForReview[idx]);
    if (indices.length > 0) {
      setReviewAttemptIndices(indices);
      setReviewAttemptActiveIndex(0);
      setReviewAttemptMode(true);
      setShowReviewSummary(false);
      onLogRef.current?.(`Entered Review Attempt Mode: ${indices.length} items to attempt`, 'info');
    }
  };

  const handleExitReviewAttemptMode = () => {
    setNormalQuestionIndex(reviewAttemptIndices[reviewAttemptActiveIndex]);
    setReviewAttemptMode(false);
    onLogRef.current?.('Exited Review Attempt Mode', 'info');
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      initQuiz();
    }, 0);
    return () => {
      clearTimeout(timer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quizData, initQuiz]);

  // Handle auto-submit on time expiry
  const handleTimeOut = useCallback(() => {
    submitFinalQuiz();
    onLogRef.current?.('Time expired! Auto-submitted quiz.', 'error');
  }, [submitFinalQuiz]);

  // Countdown timer hook
  useEffect(() => {
    if (hasStarted && timerActive && timeLeft !== null) {
      if (timeLeft <= 0) {
        const timer = setTimeout(() => {
          handleTimeOut();
        }, 0);
        return () => clearTimeout(timer);
      }
      timerRef.current = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [hasStarted, timerActive, timeLeft, handleTimeOut]);

  if (!quizData || !Array.isArray(questions) || questions.length === 0) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--error)' }}>
        <p>Invalid quiz data.</p>
      </div>
    );
  }

  const handleStart = () => {
    setHasStarted(true);
    setTimerActive(true);
    onLogRef.current?.('Started quiz', 'info');
  };

  // Options click handler (Single-select / True-False)
  const handleOptionClick = (index) => {
    if (showFeedbackState[currentQuestionIndex]) return; // already locked
    
    // Save answer
    setSavedAnswers(prev => ({ ...prev, [currentQuestionIndex]: index }));

    const isMarked = !!markedForReview[currentQuestionIndex];

    if (!isMarked) {
      // Normal question: show immediate feedback and grade it
      setShowFeedbackState(prev => ({ ...prev, [currentQuestionIndex]: true }));
      
      const isCorrect = index === currentQuestion.correctIndex;
      setQuestionResults(prev => ({ ...prev, [currentQuestionIndex]: isCorrect }));
      
      if (isCorrect) {
        onLogRef.current?.(`Correct answer on question ${currentQuestionIndex + 1}`, 'success');
      } else {
        onLogRef.current?.(`Wrong answer on question ${currentQuestionIndex + 1}`, 'warning');
      }
    } else {
      // Marked for review: just save, no immediate feedback
      onLogRef.current?.(`Selected answer on question ${currentQuestionIndex + 1} (Marked for Review)`, 'info');
    }
  };

  // Checkbox toggle handler (Multi-select)
  const handleMultiOptionToggle = (index) => {
    if (showFeedbackState[currentQuestionIndex]) return;
    setSavedAnswers(prevAnswers => {
      const current = prevAnswers[currentQuestionIndex] || [];
      const nextVal = current.includes(index) ? current.filter(i => i !== index) : [...current, index];
      return { ...prevAnswers, [currentQuestionIndex]: nextVal };
    });
  };

  // Submit multi-select answer
  const handleMultiSubmit = () => {
    if (showFeedbackState[currentQuestionIndex]) return;
    const currentSelection = savedAnswers[currentQuestionIndex] || [];
    if (currentSelection.length === 0) return;
    
    const isMarked = !!markedForReview[currentQuestionIndex];

    if (!isMarked) {
      setShowFeedbackState(prev => ({ ...prev, [currentQuestionIndex]: true }));
      
      // Check if the selected options exactly match correctIndices
      const correctIndices = currentQuestion.correctIndices || [];
      const isCorrect = 
        currentSelection.length === correctIndices.length &&
        currentSelection.every(idx => correctIndices.includes(idx));
        
      setQuestionResults(prev => ({ ...prev, [currentQuestionIndex]: isCorrect }));

      if (isCorrect) {
        onLogRef.current?.(`Correct multi-select answer on question ${currentQuestionIndex + 1}`, 'success');
      } else {
        onLogRef.current?.(`Wrong multi-select answer on question ${currentQuestionIndex + 1}`, 'warning');
      }
    } else {
      onLogRef.current?.(`Saved multi-select answer on question ${currentQuestionIndex + 1} (Marked for Review)`, 'info');
    }
  };

  const handleToggleReview = () => {
    setMarkedForReview(prev => {
      const nextVal = !prev[currentQuestionIndex];
      
      if (nextVal) {
        // Unlock and clear feedback if previously graded
        if (showFeedbackState[currentQuestionIndex]) {
          setQuestionResults(r => {
            const nextR = { ...r };
            delete nextR[currentQuestionIndex];
            return nextR;
          });
          setShowFeedbackState(f => {
            const nextF = { ...f };
            delete nextF[currentQuestionIndex];
            return nextF;
          });
        }
      } else {
        // Grade immediately if they turn review OFF and have a saved answer
        const saved = savedAnswers[currentQuestionIndex];
        if (saved !== undefined && saved !== null) {
          setShowFeedbackState(f => ({ ...f, [currentQuestionIndex]: true }));
          
          let isCorrect = false;
          if (type === 'multi-select') {
            const correctIndices = currentQuestion.correctIndices || [];
            isCorrect = 
              Array.isArray(saved) &&
              saved.length === correctIndices.length &&
              saved.every(val => correctIndices.includes(val));
          } else {
            isCorrect = saved === currentQuestion.correctIndex;
          }
          
          setQuestionResults(r => ({ ...r, [currentQuestionIndex]: isCorrect }));
        }
      }
      
      return { ...prev, [currentQuestionIndex]: nextVal };
    });
  };

  const handleSkip = () => {
    if (reviewAttemptMode) {
      if (reviewAttemptActiveIndex < reviewAttemptIndices.length - 1) {
        setReviewAttemptActiveIndex(prev => prev + 1);
      } else {
        setShowReviewSummary(true);
      }
    } else {
      if (normalQuestionIndex < questions.length - 1) {
        setNormalQuestionIndex(prev => prev + 1);
      } else {
        const unansweredIndices = questions.map((_, idx) => idx).filter(idx => savedAnswers[idx] === undefined);
        const reviewCount = Object.keys(markedForReview).filter(k => markedForReview[k]).length;
        if (unansweredIndices.length > 0) {
          setNormalQuestionIndex(unansweredIndices[0]);
          setShowReviewSummary(true);
        } else if (reviewCount > 0) {
          const reviewIndices = questions.map((_, idx) => idx).filter(idx => markedForReview[idx]);
          setNormalQuestionIndex(reviewIndices[0]);
          setShowReviewSummary(true);
        } else {
          submitFinalQuiz();
        }
      }
    }
  };

  const handleNext = () => {
    if (reviewAttemptMode) {
      if (reviewAttemptActiveIndex < reviewAttemptIndices.length - 1) {
        setReviewAttemptActiveIndex(prev => prev + 1);
      } else {
        setShowReviewSummary(true);
      }
    } else {
      if (normalQuestionIndex < questions.length - 1) {
        setNormalQuestionIndex(prev => prev + 1);
      } else {
        const unansweredIndices = questions.map((_, idx) => idx).filter(idx => savedAnswers[idx] === undefined);
        const reviewCount = Object.keys(markedForReview).filter(k => markedForReview[k]).length;
        
        if (unansweredIndices.length > 0) {
          setNormalQuestionIndex(unansweredIndices[0]);
          setShowReviewSummary(true);
        } else if (reviewCount > 0) {
          const reviewIndices = questions.map((_, idx) => idx).filter(idx => markedForReview[idx]);
          setNormalQuestionIndex(reviewIndices[0]);
          setShowReviewSummary(true);
        } else {
          submitFinalQuiz();
        }
      }
    }
  };

  // Time format helper (mm:ss)
  const formatTime = (secs) => {
    if (secs === null || secs === undefined) return '';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!hasStarted) {
    return (
      <div style={{ padding: '40px 16px', textAlign: 'center', maxWidth: '560px', margin: '0 auto', position: 'relative' }}>
        {/* Glow effect under icon */}
        <div style={{
          position: 'absolute',
          top: '30px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '72px',
          height: '72px',
          background: 'var(--accent)',
          filter: 'blur(20px)',
          opacity: 0.15,
          zIndex: 1
        }}></div>

        {/* Centered Glowing Checklist Icon Container */}
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(129, 140, 248, 0.05) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px',
          color: 'var(--accent)',
          boxShadow: '0 8px 20px rgba(99, 102, 241, 0.12), inset 0 0 12px rgba(99, 102, 241, 0.08)',
          position: 'relative',
          zIndex: 2
        }}>
          <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        </div>

        {/* Gradient Title */}
        <h2 style={{ 
          fontSize: '28px', 
          fontWeight: 800, 
          marginBottom: '12px', 
          fontFamily: 'var(--font-display)', 
          color: 'var(--text)', 
          letterSpacing: '-0.8px',
          lineHeight: '1.25'
        }}>
          {quizData.title || 'Module Quiz'}
        </h2>

        <p style={{ color: 'var(--text-light)', fontSize: '14.5px', lineHeight: '1.6', margin: '0 auto 24px', maxWidth: '440px' }}>
          Test your understanding of the concepts covered in this chapter. Complete the quiz successfully to proceed.
        </p>

        {/* Sections Summary List */}
        {sectionSummary.length > 0 && (
          <div style={{
            background: 'var(--surface-hover)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '24px',
            textAlign: 'left'
          }}>
            <h4 style={{
              fontSize: '11px',
              fontWeight: 750,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              color: 'var(--text-light)',
              marginBottom: '12px',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '6px'
            }}>
              Quiz Sections
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {sectionSummary.map(sec => {
                const secHintPenalty = sec.hintPenalty !== undefined ? sec.hintPenalty : (quizData.hintPenalty !== undefined ? quizData.hintPenalty : 0.0);
                return (
                  <div key={sec.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text)' }}>{sec.title}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                      <span>{sec.qCount} {sec.qCount === 1 ? 'Question' : 'Questions'}</span>
                      <span style={{ color: 'var(--border-strong)' }}>â€¢</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>+{sec.marksPerQuestion || 1.0} pts</span>
                      {sec.penaltyPerWrong > 0 && (
                        <>
                          <span style={{ color: 'var(--border-strong)' }}>â€¢</span>
                          <span style={{ fontWeight: 600, color: 'var(--error)' }}>-{sec.penaltyPerWrong} penalty</span>
                        </>
                      )}
                      {secHintPenalty > 0 && (
                        <>
                          <span style={{ color: 'var(--border-strong)' }}>â€¢</span>
                          <span style={{ fontWeight: 600, color: '#D97706' }}>ðŸ’¡ {(secHintPenalty * 100).toFixed(0)}% Hint Penalty</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Metric Badges */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '36px',
          flexWrap: 'wrap'
        }}>
          <div style={{
            background: 'rgba(99, 102, 241, 0.04)',
            border: '1px solid rgba(99, 102, 241, 0.1)',
            borderRadius: '20px',
            padding: '6px 14px',
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 2px 8px rgba(99, 102, 241, 0.02)'
          }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.007 5.25H3.75v.008h.007V12zm-.007 5.25h.007v.008H3.75v-.008z" />
            </svg>
            <span>{questions.length} Questions</span>
          </div>

          {timeLimit && (
            <div style={{
              background: 'rgba(245, 158, 11, 0.04)',
              border: '1px solid rgba(245, 158, 11, 0.12)',
              borderRadius: '20px',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(245, 158, 11, 0.02)'
            }}>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{formatTime(timeLimit)} Limit</span>
            </div>
          )}

          <div style={{
            background: 'rgba(16, 185, 129, 0.04)',
            border: '1px solid rgba(16, 185, 129, 0.1)',
            borderRadius: '20px',
            padding: '6px 14px',
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--success)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.02)'
          }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span>+{maxXp} XP</span>
          </div>

          {hasNegativeMarking && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.04)',
              border: '1px solid rgba(239, 68, 68, 0.12)',
              borderRadius: '20px',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--error)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(239, 68, 68, 0.02)'
            }}>
              <span>âš ï¸ Penalty Marking Active</span>
            </div>
          )}

          {hasHintPenalty && (
            <div style={{
              background: 'rgba(245, 158, 11, 0.04)',
              border: '1px solid rgba(245, 158, 11, 0.12)',
              borderRadius: '20px',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(245, 158, 11, 0.02)'
            }}>
              <span>ðŸ’¡ Hint Penalty Active</span>
            </div>
          )}
        </div>

        {/* Start Quiz Button */}
        <Button 
          variant="primary" 
          size="lg" 
          onClick={handleStart} 
          style={{ 
            paddingLeft: '56px', 
            paddingRight: '56px', 
            borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
            border: 'none',
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)',
            fontWeight: 700,
            fontSize: '15px'
          }}
        >
          Start Quiz
        </Button>
      </div>
    );
  }

  if (isFinished) {
    const finalPct = maxPossibleScore > 0 ? (score / maxPossibleScore) : 0;
    const finalStars = finalPct >= 0.9 ? 3 : finalPct >= 0.6 ? 2 : 1;
    const isPassed = finalPct >= 0.6;
    const isPerfect = finalPct === 1;

    // Calculate metrics for Finished Screen
    let correctCount = 0;
    let correctSum = 0;
    let incorrectCount = 0;
    let incorrectSum = 0;
    let skippedCount = 0;
    let hintDeductionsSum = 0;

    questions.forEach((q, idx) => {
      const saved = savedAnswers[idx];
      const isMarked = !!markedForReview[idx];
      const isCorrect = questionResults[idx];

      if (saved !== undefined && saved !== null && !isMarked) {
        if (isCorrect) {
          correctCount++;
          const baseMarks = getQuestionMarks(q);
          correctSum += baseMarks;
          if (askedForHint[idx] === true) {
            hintDeductionsSum += baseMarks * getQuestionHintPenalty(q);
          }
        } else {
          incorrectCount++;
          incorrectSum += getQuestionPenalty(q);
        }
      } else {
        skippedCount++;
      }
    });

    const roundedCorrectSum = Math.round(correctSum * 100) / 100;
    const roundedIncorrectSum = Math.round(incorrectSum * 100) / 100;
    const roundedHintDeductionsSum = Math.round(hintDeductionsSum * 100) / 100;

    return (
      <div style={{ padding: '32px 16px', textAlign: 'center', maxWidth: '560px', margin: '0 auto', position: 'relative' }}>
        {isPassed && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.8 }}>
            <svg width="100%" height="100%">
              <circle cx="20%" cy="20%" r="4" fill="#34D399" className="animate-pulse" style={{ animationDelay: '0.2s' }} />
              <circle cx="80%" cy="15%" r="6" fill="#FBBF24" className="animate-pulse" style={{ animationDelay: '0.6s' }} />
              <circle cx="10%" cy="70%" r="5" fill="#60A5FA" className="animate-pulse" style={{ animationDelay: '0.4s' }} />
              <circle cx="85%" cy="80%" r="3.5" fill="#F87171" className="animate-pulse" style={{ animationDelay: '0.8s' }} />
            </svg>
          </div>
        )}

        <div style={{
          display: 'inline-flex',
          padding: '12px',
          borderRadius: '50%',
          background: isPassed ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          color: isPassed ? 'var(--success)' : 'var(--error)',
          marginBottom: '16px'
        }}>
          {isPassed ? (
            <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
        </div>

        <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '8px', fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
          {isPerfect ? 'Perfect Score!' : isPassed ? 'Quiz Passed!' : 'Try Again!'}
        </h2>
        
        <p style={{ fontSize: '15px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          You earned <strong>{score}</strong> out of <strong>{maxPossibleScore}</strong> points ({Math.round(finalPct * 100)}%).
          {roundedHintDeductionsSum > 0 && (
            <span style={{ display: 'block', fontSize: '12.5px', color: 'var(--error)', marginTop: '4px', fontWeight: 550 }}>
              ðŸ’¡ Includes -{roundedHintDeductionsSum} pts hint penalty deductions.
            </span>
          )}
        </p>

        {/* Detailed Scorecard */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          maxWidth: '480px',
          margin: '0 auto 20px',
        }}>
          <div style={{
            background: 'rgba(16, 185, 129, 0.03)',
            border: '1px solid rgba(16, 185, 129, 0.1)',
            borderRadius: '10px',
            padding: '10px 8px',
            textAlign: 'center'
          }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Correct</span>
            <strong style={{ fontSize: '15px', color: 'var(--success)', fontWeight: 700 }}>{correctCount}</strong>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>+{roundedCorrectSum} pts</span>
          </div>

          <div style={{
            background: 'rgba(239, 68, 68, 0.03)',
            border: '1px solid rgba(239, 68, 68, 0.1)',
            borderRadius: '10px',
            padding: '10px 8px',
            textAlign: 'center'
          }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Incorrect</span>
            <strong style={{ fontSize: '15px', color: 'var(--error)', fontWeight: 700 }}>{incorrectCount}</strong>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>-{roundedIncorrectSum} pts</span>
          </div>

          <div style={{
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: '10px',
            padding: '10px 8px',
            textAlign: 'center'
          }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Skipped</span>
            <strong style={{ fontSize: '15px', color: 'var(--text)', fontWeight: 700 }}>{skippedCount}</strong>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>0.0 pts</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifySelf: 'center', justifyContent: 'center', marginBottom: '16px', gap: '8px' }}>
          <StarRating stars={finalStars} size={28} />
        </div>

        <div style={{ 
          background: 'var(--bg)', 
          border: '1px solid var(--border)', 
          borderRadius: '12px', 
          padding: '12px 18px', 
          display: 'inline-flex', 
          gap: '18px', 
          marginBottom: '24px' 
        }}>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block' }}>XP Earned</span>
            <strong style={{ fontSize: '16px', color: 'var(--warning)', fontWeight: 700 }}>+{Math.round(finalPct * maxXp)} XP</strong>
          </div>
          <div style={{ width: '1px', background: 'var(--border)' }}></div>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block' }}>Stars Received</span>
            <strong style={{ fontSize: '16px', color: '#F59E0B', fontWeight: 700 }}>{finalStars} â˜…</strong>
          </div>
          {roundedHintDeductionsSum > 0 && (
            <>
              <div style={{ width: '1px', background: 'var(--border)' }}></div>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, display: 'block' }}>Hint Penalty</span>
                <strong style={{ fontSize: '16px', color: 'var(--error)', fontWeight: 700 }}>-{roundedHintDeductionsSum} pts</strong>
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', alignItems: 'center' }}>
          <Button variant="outline" size="md" onClick={initQuiz} style={{ borderRadius: '10px', paddingLeft: '20px', paddingRight: '20px' }}>
            Retake Quiz
          </Button>
          {isPassed && (
            <p style={{ margin: 0, display: 'flex', alignItems: 'center', fontSize: '12.5px', color: 'var(--text-light)', fontStyle: 'italic' }}>
              {autoAdvanceTimeLeft !== null && autoAdvanceTimeLeft > 0 
                ? `Advancing to next lesson in ${autoAdvanceTimeLeft}s...` 
                : 'Progress saved. You can proceed!'}
            </p>
          )}
        </div>
      </div>
    );
  }


  return (
    <div style={{ padding: '8px 0', maxWidth: '640px', margin: '0 auto' }}>
      
      {/* Quiz Progress Bar & HUD */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            {reviewAttemptMode 
              ? `Reviewing Item ${reviewAttemptActiveIndex + 1} of ${reviewAttemptIndices.length}` 
              : `Question ${currentQuestionIndex + 1} of ${questions.length}`
            }
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {reviewAttemptMode && (
              <button 
                onClick={handleExitReviewAttemptMode}
                style={{
                  background: 'rgba(99, 102, 241, 0.05)',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--accent)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'inline-flex',
                  alignItems: 'center'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.15)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.05)'; }}
              >
                Show All Questions
              </button>
            )}
            {timeLeft !== null && (
              <span style={{ 
                fontSize: '12px', 
                fontWeight: 700, 
                color: timeLeft <= 15 ? 'var(--error)' : 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: timeLeft <= 15 ? 'rgba(239,68,68,0.1)' : 'rgba(0,0,0,0.02)',
                padding: '3px 6px',
                borderRadius: '5px'
              }}>
                <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {formatTime(timeLeft)}
              </span>
            )}
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Score: {score} / {maxPossibleScore}
            </span>
            <button 
              onClick={() => {
                const unansweredIndices = questions.map((_, idx) => idx).filter(idx => savedAnswers[idx] === undefined);
                const reviewCount = Object.keys(markedForReview).filter(k => markedForReview[k]).length;
                if (unansweredIndices.length > 0) {
                  setCurrentQuestionIndex(unansweredIndices[0]);
                  setShowReviewSummary(true);
                } else if (reviewCount > 0) {
                  const reviewIndices = questions.map((_, idx) => idx).filter(idx => markedForReview[idx]);
                  setCurrentQuestionIndex(reviewIndices[0]);
                  setShowReviewSummary(true);
                } else {
                  setShowReviewSummary(true);
                }
              }}
              style={{
                background: 'rgba(99, 102, 241, 0.08)',
                border: 'none',
                borderRadius: '4px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'inline-flex',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.15)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.08)'; }}
            >
              Submit Quiz
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '16px', height: 'auto', width: '100%', flexWrap: 'wrap' }}>
          {sectionsWithQuestions.map((group) => {
            const isCurrentGroup = group.indices.includes(currentQuestionIndex);
            return (
              <div key={group.id} style={{ 
                flex: group.indices.length, 
                minWidth: `${group.indices.length * 20}px`,
                display: 'flex', 
                flexDirection: 'column', 
                gap: '4px' 
              }}>
                <span style={{ 
                  fontSize: '9px', 
                  fontWeight: 800, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  color: isCurrentGroup ? 'var(--accent)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  transition: 'color 0.2s'
                }}>
                  {group.title}
                </span>
                <div style={{ display: 'flex', gap: '4px', height: '6px', width: '100%' }}>
                  {group.indices.map((idx) => {
                    let bg = 'var(--border)';
                    let cursor = 'pointer';
                    let title = `Go to question ${idx + 1}`;
                    
                    if (idx === currentQuestionIndex) {
                      bg = 'var(--accent)';
                    } else if (markedForReview[idx]) {
                      bg = '#F59E0B'; // Marked for Review
                    } else if (showFeedbackState[idx]) {
                      bg = questionResults[idx] ? 'var(--success)' : 'var(--error)';
                    } else if (savedAnswers[idx] !== undefined) {
                      bg = '#818CF8'; // Answered but not graded yet
                    }
                    
                    return (
                      <div 
                        key={idx} 
                        title={title}
                        onClick={() => {
                          setCurrentQuestionIndex(idx);
                        }}
                        style={{ 
                          flex: 1, 
                          height: '100%', 
                          background: bg, 
                          borderRadius: '2px', 
                          cursor: cursor,
                          transition: 'background 0.25s ease' 
                        }} 
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ 
        background: 'var(--surface)', 
        padding: '24px 20px', 
        borderRadius: '16px', 
        border: '1px solid var(--border)', 
        boxShadow: '0 8px 24px rgba(0,0,0,0.02)',
        position: 'relative'
      }}>
        
        {/* Section Title Banner */}
        {(() => {
          const currentSection = Array.isArray(quizData?.sections) && currentQuestion
            ? quizData.sections.find(s => s.id === currentQuestion.sectionId)
            : null;
          const currentGroup = sectionsWithQuestions.find(g => g.indices.includes(currentQuestionIndex));
          const groupIndex = currentGroup ? currentGroup.indices.indexOf(currentQuestionIndex) : 0;
          const groupTotal = currentGroup ? currentGroup.indices.length : 0;

          return (
            <div style={{
              marginBottom: '16px',
              paddingBottom: '10px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                color: currentSection ? 'var(--accent)' : 'var(--text-muted)'
              }}>
                ðŸ“ {currentSection ? `Section: ${currentSection.title}` : 'General Section'}
              </span>
              <span style={{
                fontSize: '11.5px',
                color: 'var(--text-light)',
                fontWeight: 650
              }}>
                Item {groupIndex + 1} of {groupTotal}
              </span>
            </div>
          );
        })()}
        
        {/* Question Type & Section/Marks Badges */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <Badge variant={type === 'multi-select' ? 'blue' : type === 'true-false' ? 'orange' : 'default'}>
            {type === 'multi-select' ? 'Multiple Answers' : type === 'true-false' ? 'True / False' : 'Single Choice'}
          </Badge>
          {(() => {
            const section = Array.isArray(quizData?.sections) 
              ? quizData.sections.find(s => s.id === currentQuestion.sectionId)
              : null;
            const qMarks = getQuestionMarks(currentQuestion);
            const qPenalty = getQuestionPenalty(currentQuestion);
            const qHintPenalty = getQuestionHintPenalty(currentQuestion);
            return (
              <>
                {section && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: 'rgba(99, 102, 241, 0.08)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(99, 102, 241, 0.15)'
                  }}>
                    {section.title}
                  </span>
                )}
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: qPenalty > 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                  color: qPenalty > 0 ? 'var(--error)' : 'var(--success)',
                  border: qPenalty > 0 ? '1px solid rgba(239, 68, 68, 0.15)' : '1px solid rgba(16, 185, 129, 0.15)'
                }}>
                  {qPenalty > 0 ? `Penalty: -${qPenalty}x` : 'No Penalty'}
                </span>
                {qHintPenalty > 0 && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: 'rgba(251, 191, 36, 0.08)',
                    color: '#D97706',
                    border: '1px solid rgba(251, 191, 36, 0.15)'
                  }}>
                    Hint: -{qHintPenalty * 100}%
                  </span>
                )}
                {qMarks > 0 && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: 'rgba(16, 185, 129, 0.08)',
                    color: 'var(--success)',
                    border: '1px solid rgba(16, 185, 129, 0.15)'
                  }}>
                    +{qMarks} Marks
                  </span>
                )}
              </>
            );
          })()}
        </div>

        <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '16px', lineHeight: '1.45', color: 'var(--text)' }}>
          <RichTextRenderer text={currentQuestion.question} />
        </h3>

        {/* Options layout */}
        <div style={{ 
          display: 'flex', 
          flexDirection: type === 'true-false' ? 'row' : 'column', 
          gap: '8px',
          width: '100%' 
        }}>
          {currentQuestion.options.map((opt, idx) => {
            let itemBg = 'var(--bg)';
            let itemBorder = '1px solid var(--border)';
            let itemColor = 'var(--text)';
            let icon = null;

            if (type === 'multi-select') {
              const isSelected = selectedOptions.includes(idx);
              if (showFeedback) {
                const correctIndices = currentQuestion.correctIndices || [];
                const isCorrectOption = correctIndices.includes(idx);
                
                if (isCorrectOption) {
                  itemBg = 'rgba(16, 185, 129, 0.1)';
                  itemBorder = '1px solid var(--success)';
                  itemColor = 'var(--success)';
                  icon = <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>;
                } else if (isSelected) {
                  itemBg = 'rgba(239, 68, 68, 0.1)';
                  itemBorder = '1px solid var(--error)';
                  itemColor = 'var(--error)';
                  icon = <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
                }
              } else if (isSelected) {
                itemBorder = '2px solid var(--accent)';
                itemBg = 'rgba(99, 102, 241, 0.05)';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleMultiOptionToggle(idx)}
                  disabled={showFeedback}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    background: itemBg,
                    border: itemBorder,
                    borderRadius: '8px',
                    color: itemColor,
                    fontSize: '14.5px',
                    textAlign: 'left',
                    cursor: showFeedback ? 'default' : 'pointer',
                    transition: 'all 0.15s ease',
                    width: '100%',
                    flex: 1
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '4px',
                      border: selectedOptions.includes(idx) ? '2px solid var(--accent)' : '2px solid var(--border-strong)',
                      background: selectedOptions.includes(idx) ? 'var(--accent)' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      transition: 'all 0.15s'
                    }}>
                      {selectedOptions.includes(idx) && (
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    <span><RichTextRenderer text={opt} inline /></span>
                  </div>
                  {icon && <span>{icon}</span>}
                </button>
              );
            } else {
              // Single-select or True-False
              const isSelected = selectedOption === idx;
              if (showFeedback) {
                if (idx === currentQuestion.correctIndex) {
                  itemBg = 'rgba(16, 185, 129, 0.1)';
                  itemBorder = '1px solid var(--success)';
                  itemColor = 'var(--success)';
                  icon = <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>;
                } else if (isSelected) {
                  itemBg = 'rgba(239, 68, 68, 0.1)';
                  itemBorder = '1px solid var(--error)';
                  itemColor = 'var(--error)';
                  icon = <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
                }
              } else if (isSelected) {
                itemBorder = '2px solid var(--accent)';
                itemBg = 'rgba(99, 102, 241, 0.05)';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleOptionClick(idx)}
                  disabled={showFeedback}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    background: itemBg,
                    border: itemBorder,
                    borderRadius: '8px',
                    color: itemColor,
                    fontSize: '14.5px',
                    textAlign: 'left',
                    cursor: showFeedback ? 'default' : 'pointer',
                    transition: 'all 0.15s ease',
                    width: '100%',
                    flex: 1
                  }}
                  onMouseEnter={(e) => { if (!showFeedback) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-hover)'; } }}
                  onMouseLeave={(e) => { if (!showFeedback) { e.currentTarget.style.borderColor = isSelected ? 'var(--accent)' : 'var(--border)'; e.currentTarget.style.background = isSelected ? 'rgba(99, 102, 241, 0.05)' : 'var(--bg)'; } }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid var(--accent)' : '2px solid var(--border-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s'
                    }}>
                      {isSelected && (
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)' }}></div>
                      )}
                    </div>
                    <span><RichTextRenderer text={opt} inline /></span>
                  </div>
                  {icon && <span>{icon}</span>}
                </button>
              );
            }
          })}
        </div>

        {/* Feedback Area */}
        {showFeedback && (
          <div style={{ 
            marginTop: '16px', 
            padding: '12px 16px', 
            borderRadius: '8px', 
            background: (
              type === 'multi-select' 
                ? (selectedOptions.length === (currentQuestion.correctIndices || []).length && selectedOptions.every(idx => (currentQuestion.correctIndices || []).includes(idx)))
                : (selectedOption === currentQuestion.correctIndex)
            ) ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
            border: `1px solid ${
              (
                type === 'multi-select'
                  ? (selectedOptions.length === (currentQuestion.correctIndices || []).length && selectedOptions.every(idx => (currentQuestion.correctIndices || []).includes(idx)))
                  : (selectedOption === currentQuestion.correctIndex)
              ) ? 'var(--success)' : 'var(--error)'
            }`,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              color: (
                type === 'multi-select'
                  ? (selectedOptions.length === (currentQuestion.correctIndices || []).length && selectedOptions.every(idx => (currentQuestion.correctIndices || []).includes(idx)))
                  : (selectedOption === currentQuestion.correctIndex)
              ) ? 'var(--success)' : 'var(--error)', 
              fontWeight: 700,
              fontSize: '14px'
            }}>
              {(
                type === 'multi-select'
                  ? (selectedOptions.length === (currentQuestion.correctIndices || []).length && selectedOptions.every(idx => (currentQuestion.correctIndices || []).includes(idx)))
                  : (selectedOption === currentQuestion.correctIndex)
              ) ? (
                <>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>
                  Correct!
                </>
              ) : (
                <>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  Incorrect
                </>
              )}
            </div>
            <div style={{ margin: 0, fontSize: '13.5px', lineHeight: '1.45', color: 'var(--text)' }}>
              <RichTextRenderer text={
                (
                  type === 'multi-select'
                    ? (selectedOptions.length === (currentQuestion.correctIndices || []).length && selectedOptions.every(idx => (currentQuestion.correctIndices || []).includes(idx)))
                    : (selectedOption === currentQuestion.correctIndex)
                )
                  ? (currentQuestion.correctMessage || 'Great job!')
                  : (currentQuestion.wrongMessage || 'That is not the correct answer.')
              } />
            </div>
          </div>
        )}

        {/* Hint Disclosure */}
        {!showFeedback && currentQuestion.hint && (
          <div style={{ marginTop: '16px', textAlign: 'center' }}>
            {!showHint ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                {getQuestionHintPenalty(currentQuestion) > 0 && (
                  <div style={{ 
                    fontSize: '12px', 
                    color: '#D97706', 
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    marginBottom: '4px'
                  }}>
                    <span>âš ï¸ Using this hint will deduct {(getQuestionHintPenalty(currentQuestion) * 100).toFixed(0)}% of the marks earned for this question.</span>
                  </div>
                )}
                <button 
                  onClick={() => {
                    setAskedForHint(prev => ({ ...prev, [currentQuestionIndex]: true }));
                  }}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: 'var(--accent)', 
                    fontSize: '13px', 
                    fontWeight: 600, 
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  Need a hint?
                </button>
              </div>
            ) : (
              <div style={{ 
                padding: '10px 14px', 
                background: 'rgba(99, 102, 241, 0.06)', 
                border: '1px dashed rgba(99, 102, 241, 0.25)', 
                borderRadius: '8px', 
                fontSize: '13px', 
                color: 'var(--accent)',
                lineHeight: '1.4',
                textAlign: 'left'
              }}>
                <strong>Hint:</strong> <RichTextRenderer text={currentQuestion.hint} inline />
                {getQuestionHintPenalty(currentQuestion) > 0 && (
                  <div style={{ fontSize: '11px', color: '#D97706', marginTop: '4px', fontWeight: 600 }}>
                    ðŸ’¡ {(getQuestionHintPenalty(currentQuestion) * 100).toFixed(0)}% Hint Penalty applied to this question.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Unified Bottom Navigation Panel */}
        <div style={{ 
          marginTop: '20px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          borderTop: '1px solid var(--border)',
          paddingTop: '16px'
        }}>
          {/* Left Side: Back & Review */}
          <div style={{ display: 'flex', gap: '8px' }}>
            {((reviewAttemptMode ? reviewAttemptActiveIndex : normalQuestionIndex) > 0) && (
              <Button 
                variant="outline" 
                size="md" 
                onClick={() => {
                  if (reviewAttemptMode) {
                    setReviewAttemptActiveIndex(prev => Math.max(0, prev - 1));
                  } else {
                    setNormalQuestionIndex(prev => Math.max(0, prev - 1));
                  }
                }}
                style={{ borderRadius: '8px' }}
              >
                â† Back
              </Button>
            )}
            {!hasSelectedOption && (
              <Button 
                variant={markedForReview[currentQuestionIndex] ? 'warning' : 'outline'}
                size="md"
                onClick={handleToggleReview}
                style={{ 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px',
                  background: markedForReview[currentQuestionIndex] ? 'rgba(245, 158, 11, 0.1)' : 'transparent',
                  borderColor: markedForReview[currentQuestionIndex] ? '#F59E0B' : 'var(--border)',
                  color: markedForReview[currentQuestionIndex] ? '#D97706' : 'var(--text)'
                }}
              >
                <svg width="14" height="14" fill={markedForReview[currentQuestionIndex] ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a4.859 4.859 0 012.213-.031V4.5a3.181 3.181 0 00-2.213-.017l-3.114.73a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                </svg>
                {markedForReview[currentQuestionIndex] ? 'Marked' : 'Mark for Review'}
              </Button>
            )}
          </div>
 
          {/* Right Side: Skip / Save & Next / Confirm */}
          <div style={{ display: 'flex', gap: '8px' }}>
            {savedAnswers[currentQuestionIndex] === undefined && (
              <Button 
                variant="outline" 
                size="md" 
                onClick={handleSkip}
                style={{ borderRadius: '8px' }}
              >
                Skip
              </Button>
            )}
            
            {showFeedbackState[currentQuestionIndex] ? (
              <Button variant="primary" size="md" onClick={handleNext} style={{ borderRadius: '8px' }}>
                {currentQuestionIndex < questions.length - 1 ? 'Next â†’' : 'Review Summary'}
              </Button>
            ) : markedForReview[currentQuestionIndex] ? (
              hasSelectedOption ? (
                <Button 
                  variant="primary" 
                  size="md" 
                  onClick={handleToggleReview}
                  style={{ 
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
                    border: 'none',
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)',
                    fontWeight: 700,
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Confirm
                </Button>
              ) : (
                <Button 
                  variant="primary" 
                  size="md" 
                  onClick={handleNext}
                  style={{ borderRadius: '8px' }}
                >
                  {currentQuestionIndex < questions.length - 1 ? 'Save & Next â†’' : 'Review Summary'}
                </Button>
              )
            ) : type === 'multi-select' ? (
              <Button 
                variant="primary" 
                size="md" 
                onClick={handleMultiSubmit} 
                disabled={selectedOptions.length === 0}
                style={{ borderRadius: '8px' }}
              >
                Submit Answer
              </Button>
            ) : (
              <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                Select an option to submit
              </span>
            )}
          </div>
        </div>
      </div>

      {/* CBT Review Modal Overlay */}
      {showReviewSummary && (
        <div className="modal-overlay" onClick={() => setShowReviewSummary(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ 
            maxWidth: '460px', 
            padding: '32px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '20px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15), 0 0 80px rgba(99, 102, 241, 0.05)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Top Glow Accent */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: '50%',
              transform: 'translateX(-50%)',
              width: '120px',
              height: '3px',
              background: 'linear-gradient(90deg, transparent, var(--accent), transparent)'
            }}></div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(99, 102, 241, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent)'
                }}>
                  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <h3 style={{ margin: 0, fontWeight: 800, fontSize: '18px', color: 'var(--text)', fontFamily: 'var(--font-display)' }}>
                  Quiz Status Summary
                </h3>
              </div>
              <button 
                onClick={() => setShowReviewSummary(false)}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--text-light)', 
                  fontSize: '18px', 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(0,0,0,0.05)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
              >âœ•</button>
            </div>
            
            <p style={{ color: 'var(--text-light)', marginBottom: '24px', fontSize: '13.5px', lineHeight: '1.6', textAlign: 'left' }}>
              You have navigated through the questions. Here is a breakdown of your progress before final grading.
            </p>

            {/* Statistics Grid */}
            <div style={{ 
              display: 'flex',
              flexDirection: 'column',
              gap: '10px', 
              marginBottom: '28px' 
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '10px' }}>
                <span style={{ fontSize: '13.5px', color: 'var(--text-muted)', fontWeight: 600 }}>Attempted Questions</span>
                <strong style={{ fontSize: '15px', color: 'var(--text)', fontWeight: 700 }}>{Object.keys(savedAnswers).length} / {questions.length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(239, 68, 68, 0.02)', border: '1px solid rgba(239, 68, 68, 0.08)', borderRadius: '10px' }}>
                <span style={{ fontSize: '13.5px', color: 'var(--error)', fontWeight: 600 }}>Skipped (Unanswered)</span>
                <strong style={{ fontSize: '15px', color: 'var(--error)', fontWeight: 700 }}>{questions.length - Object.keys(savedAnswers).length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(245, 158, 11, 0.02)', border: '1px solid rgba(245, 158, 11, 0.08)', borderRadius: '10px' }}>
                <span style={{ fontSize: '13.5px', color: '#D97706', fontWeight: 600 }}>Marked for Review</span>
                <strong style={{ fontSize: '15px', color: '#F59E0B', fontWeight: 700 }}>{Object.keys(markedForReview).filter(k => markedForReview[k]).length}</strong>
              </div>
            </div>

            {/* Section Status breakdown */}
            {sectionStats.length > 0 && (
              <div style={{ marginBottom: '24px', textAlign: 'left' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
                  Section Status
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {sectionStats.map((sec, sIdx) => (
                    <div key={sIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                      <span style={{ color: 'var(--text)' }}>{sec.title}</span>
                      <strong style={{ color: sec.attempted === sec.total ? 'var(--success)' : 'var(--text-muted)' }}>
                        {sec.attempted} / {sec.total}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <Button 
                variant="outline" 
                onClick={handleEnterReviewAttemptMode}
                style={{ 
                  borderRadius: '10px', 
                  fontSize: '13px', 
                  padding: '10px 18px',
                  fontWeight: 600
                }}
              >
                Attempt skipped questions
              </Button>
              <Button 
                variant="primary" 
                onClick={submitFinalQuiz}
                style={{ 
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)',
                  fontSize: '13px',
                  padding: '10px 20px',
                  fontWeight: 700
                }}
              >
                Submit Quiz
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// â”€â”€â”€ MatchingRenderer â€” renders a JSON-based Pairs Matching natively â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MatchingRenderer({ matchingData, maxXp, onComplete, onAdvance, onScore, onXp, onStars, onLog }) {
  const title = matchingData.title || "Match the Columns";
  const rawPairs = useMemo(() => matchingData.pairs || [], [matchingData.pairs]);
  const timeLimit = typeof matchingData.timeLimit === 'number' ? matchingData.timeLimit : 180;
  
  const onCompleteRef = useRef(onComplete);
  const onScoreRef = useRef(onScore);
  const onXpRef = useRef(onXp);
  const onStarsRef = useRef(onStars);
  const onLogRef = useRef(onLog);
  const onAdvanceRef = useRef(onAdvance);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onScoreRef.current = onScore;
    onXpRef.current = onXp;
    onStarsRef.current = onStars;
    onLogRef.current = onLog;
    onAdvanceRef.current = onAdvance;
  });

  const getPairMarks = useCallback((p) => {
    if (p.marks !== undefined && typeof p.marks === 'number') return p.marks;
    return 1.0;
  }, []);

  const getPairPenalty = useCallback((p) => {
    if (p.penalty !== undefined && typeof p.penalty === 'number') return p.penalty;
    if (matchingData.penaltyPerWrong !== undefined && typeof matchingData.penaltyPerWrong === 'number') {
      return matchingData.penaltyPerWrong;
    }
    if (matchingData.negativeMarking === true) return 0.25;
    return 0.0;
  }, [matchingData.penaltyPerWrong, matchingData.negativeMarking]);

  const getPairHintPenalty = useCallback((p) => {
    if (p.hintPenalty !== undefined && typeof p.hintPenalty === 'number') return p.hintPenalty;
    if (matchingData.hintPenalty !== undefined && typeof matchingData.hintPenalty === 'number') {
      return matchingData.hintPenalty;
    }
    return 0.0;
  }, [matchingData.hintPenalty]);

  const [hasStarted, setHasStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  
  // Two-way selection state
  const [selectedLeftId, setSelectedLeftId] = useState(null);
  const [selectedRightId, setSelectedRightId] = useState(null);
  const [wrongFlashLeftId, setWrongFlashLeftId] = useState(null);
  const [wrongFlashRightId, setWrongFlashRightId] = useState(null);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [proposedMatches, setProposedMatches] = useState({});
  const [wrongFlashIds, setWrongFlashIds] = useState(new Set());
  const containerRef = useRef(null);

  // We track the initial shuffled definition IDs order
  const [shuffledDefIds, setShuffledDefIds] = useState([]);
  const [matchedIds, setMatchedIds] = useState(new Set());
  const [incorrectAttempts, setIncorrectAttempts] = useState({});
  const [hintsUsed, setHintsUsed] = useState({});
  const [confirmingHintFor, setConfirmingHintFor] = useState(null);

  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);
  const [autoAdvanceTimeLeft, setAutoAdvanceTimeLeft] = useState(null);

  const maxPossibleScore = useMemo(() => {
    return rawPairs.reduce((sum, p) => sum + getPairMarks(p), 0);
  }, [rawPairs, getPairMarks]);

  const currentPoints = useMemo(() => {
    let score = 0;
    rawPairs.forEach(p => {
      if (matchedIds.has(p.id)) {
        const base = getPairMarks(p);
        if (hintsUsed[p.id]) {
          const hp = getPairHintPenalty(p);
          const dec = hp <= 1.0 ? base * hp : hp;
          score += Math.max(0, base - dec);
        } else {
          score += base;
        }
      }
      const incorrectCount = incorrectAttempts[p.id] || 0;
      if (incorrectCount > 0) {
        score -= incorrectCount * getPairPenalty(p);
      }
    });
    return Math.max(0, Math.round(score * 100) / 100);
  }, [rawPairs, matchedIds, hintsUsed, incorrectAttempts, getPairMarks, getPairHintPenalty, getPairPenalty]);

  // Compute ordered rows so matched pairs snap side-by-side and bubble to the top
  const orderedRows = useMemo(() => {
    if (shuffledDefIds.length === 0) return [];

    const matchedPairs = rawPairs.filter(p => matchedIds.has(p.id));
    const unmatchedPairs = rawPairs.filter(p => !matchedIds.has(p.id));

    // Unmatched definition IDs in their relative initial shuffled order
    const unmatchedPool = shuffledDefIds.filter(id => !matchedIds.has(id));
    let poolIndex = 0;

    const rows = [];

    // Matched rows go to the top
    matchedPairs.forEach(p => {
      rows.push({
        concept: p,
        definition: { id: p.id, right: p.right },
        isMatched: true
      });
    });

    // Unmatched rows go below
    unmatchedPairs.forEach(p => {
      const poolId = unmatchedPool[poolIndex++];
      const poolPair = rawPairs.find(item => item.id === poolId);
      rows.push({
        concept: p,
        definition: poolId ? { id: poolId, right: poolPair ? poolPair.right : "" } : null,
        isMatched: false
      });
    });

    return rows;
  }, [rawPairs, matchedIds, shuffledDefIds]);

  const shuffleRight = () => {
    const ids = rawPairs.map(p => p.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledDefIds(ids);
  };

  const initMatching = useCallback(() => {
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setWrongFlashLeftId(null);
    setWrongFlashRightId(null);
    setMatchedIds(new Set());
    setIncorrectAttempts({});
    setProposedMatches({});
    setIsReviewMode(false);
    setWrongFlashIds(new Set());
    setHintsUsed({});
    setConfirmingHintFor(null);
    setIsFinished(false);
    setHasStarted(false);
    setTimeLeft(timeLimit);
    setAutoAdvanceTimeLeft(null);
    
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(false);

    onLogRef.current?.(`Initialized matching chapter: ${title}`, 'info');
  }, [title, timeLimit, setConfirmingHintFor]);

  useEffect(() => {
    const timer = setTimeout(() => {
      initMatching();
    }, 0);
    return () => {
      clearTimeout(timer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [initMatching]);

  const handleStart = () => {
    shuffleRight();
    setHasStarted(true);
    setTimerActive(true);
    onLogRef.current?.(`Started matching game. Timer set to ${timeLimit}s.`, 'info');
  };

  const handleToggleReviewMode = () => {
    setIsReviewMode(prev => {
      const nextMode = !prev;
      if (nextMode) {
        const nextProposed = {};
        matchedIds.forEach(id => {
          nextProposed[id] = id;
        });
        setProposedMatches(nextProposed);
      } else {
        setProposedMatches({});
      }
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setWrongFlashLeftId(null);
      setWrongFlashRightId(null);
      setWrongFlashIds(new Set());
      return nextMode;
    });
  };

  const makeProposedMatch = (leftId, rightId) => {
    setProposedMatches(prev => {
      const next = { ...prev };

      if (matchedIds.has(leftId) || matchedIds.has(rightId)) return prev;

      if (prev[leftId] === rightId) {
        delete next[leftId];
        onLogRef.current?.(`Dissolved proposed match between ${leftId} and ${rightId}`, 'info');
        return next;
      }

      Object.keys(prev).forEach(cId => {
        if (prev[cId] === rightId) {
          delete next[cId];
        }
      });

      next[leftId] = rightId;
      onLogRef.current?.(`Proposed match: ${leftId} -> ${rightId}`, 'info');

      // Scroll to the top of the container
      setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);

      return next;
    });

    setSelectedLeftId(null);
    setSelectedRightId(null);
  };

  const submitProposedMatches = () => {
    let newlyMatchedCount = 0;
    const incorrectPairs = [];

    const nextMatches = new Set(matchedIds);
    const nextProposed = { ...proposedMatches };

    Object.keys(proposedMatches).forEach(conceptId => {
      const definitionId = proposedMatches[conceptId];
      if (conceptId === definitionId) {
        nextMatches.add(conceptId);
        delete nextProposed[conceptId];
        newlyMatchedCount++;
      } else {
        incorrectPairs.push({ conceptId, definitionId });
      }
    });

    setMatchedIds(nextMatches);

    if (incorrectPairs.length > 0) {
      const nextIncorrect = { ...incorrectAttempts };
      const flashIds = new Set();
      
      incorrectPairs.forEach(pair => {
        nextIncorrect[pair.conceptId] = (nextIncorrect[pair.conceptId] || 0) + 1;
        flashIds.add(pair.conceptId);
        flashIds.add(pair.definitionId);
      });
      
      setIncorrectAttempts(nextIncorrect);
      setWrongFlashIds(flashIds);
      
      onLogRef.current?.(`Submitted matches: ${incorrectPairs.length} incorrect. Penalty applied.`, 'error');

      // Dissolve wrong matches after 800ms
      setTimeout(() => {
        setProposedMatches(prev => {
          const next = { ...prev };
          incorrectPairs.forEach(pair => {
            delete next[pair.conceptId];
          });
          return next;
        });
        setWrongFlashIds(new Set());
      }, 800);
    } else {
      setProposedMatches(nextProposed);
    }

    if (newlyMatchedCount > 0) {
      onLogRef.current?.(`Submitted matches: ${newlyMatchedCount} correct.`, 'success');
      // Scroll to top on correct matches
      setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    }

    if (nextMatches.size === rawPairs.length) {
      setTimeout(() => submitMatching(false), 500);
    }
  };

  const timeLeftRef = useRef(timeLeft);
  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  const submitMatching = useCallback((expired = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(false);
    setIsFinished(true);

    let finalMatchedIds = new Set(matchedIds);
    let finalIncorrectAttempts = { ...incorrectAttempts };

    if (expired) {
      Object.keys(proposedMatches).forEach(conceptId => {
        const definitionId = proposedMatches[conceptId];
        if (conceptId === definitionId) {
          finalMatchedIds.add(conceptId);
        } else {
          finalIncorrectAttempts[conceptId] = (finalIncorrectAttempts[conceptId] || 0) + 1;
        }
      });
      setMatchedIds(finalMatchedIds);
      setIncorrectAttempts(finalIncorrectAttempts);
      setProposedMatches({});
    }

    let score = 0;
    rawPairs.forEach(p => {
      if (finalMatchedIds.has(p.id)) {
        const base = getPairMarks(p);
        if (hintsUsed[p.id]) {
          const hp = getPairHintPenalty(p);
          const dec = hp <= 1.0 ? base * hp : hp;
          score += Math.max(0, base - dec);
        } else {
          score += base;
        }
      }
      const incorrectCount = finalIncorrectAttempts[p.id] || 0;
      if (incorrectCount > 0) {
        score -= incorrectCount * getPairPenalty(p);
      }
    });

    const finalScore = Math.max(0, Math.round(score * 100) / 100);
    const finalPct = maxPossibleScore > 0 ? (finalScore / maxPossibleScore) : 0;
    const stars = finalPct >= 0.9 ? 3 : finalPct >= 0.6 ? 2 : 1;

    if (finalPct >= 0.6) {
      setAutoAdvanceTimeLeft(5);
    } else {
      setAutoAdvanceTimeLeft(null);
    }

    onScoreRef.current?.(finalScore, maxPossibleScore);
    onXpRef.current?.(Math.round(finalPct * maxXp), maxXp);
    onStarsRef.current?.(stars);
    onCompleteRef.current?.();

    if (expired) {
      onLogRef.current?.(`Matching time expired. Submitted score: ${finalScore}/${maxPossibleScore}`, 'warning');
    } else {
      onLogRef.current?.(`Completed matching board. Score: ${finalScore}/${maxPossibleScore}`, 'success');
    }
  }, [maxPossibleScore, maxXp, matchedIds, incorrectAttempts, proposedMatches, hintsUsed, rawPairs, getPairMarks, getPairHintPenalty, getPairPenalty]);

  useEffect(() => {
    if (timerActive && timeLeftRef.current > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            submitMatching(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive, submitMatching]);

  useEffect(() => {
    let timer = null;
    if (autoAdvanceTimeLeft !== null && autoAdvanceTimeLeft > 0) {
      timer = setTimeout(() => {
        setAutoAdvanceTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (autoAdvanceTimeLeft === 0) {
      onAdvanceRef.current?.();
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [autoAdvanceTimeLeft]);

  const handleLeftCardClick = (id) => {
    if (isFinished || matchedIds.has(id)) return;
    setWrongFlashLeftId(null);
    setWrongFlashRightId(null);

    if (selectedLeftId === id) {
      setSelectedLeftId(null);
      return;
    }

    if (isReviewMode) {
      if (selectedRightId) {
        makeProposedMatch(id, selectedRightId);
      } else {
        setSelectedLeftId(id);
      }
    } else {
      setSelectedLeftId(id);
      setConfirmingHintFor(null);

      // Two-way match check
      if (selectedRightId) {
        if (id === selectedRightId) {
          const nextMatches = new Set(matchedIds);
          nextMatches.add(id);
          setMatchedIds(nextMatches);
          setSelectedLeftId(null);
          setSelectedRightId(null);
          onLogRef.current?.(`Correctly matched pair ID: ${id}`, 'success');

          // Scroll to the top of the container
          setTimeout(() => {
            containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 50);

          if (nextMatches.size === rawPairs.length) {
            setTimeout(() => submitMatching(false), 500);
          }
        } else {
          setWrongFlashLeftId(id);
          setWrongFlashRightId(selectedRightId);
          setIncorrectAttempts(prev => ({
            ...prev,
            [id]: (prev[id] || 0) + 1
          }));
          onLogRef.current?.(`Incorrect match attempt between left ${id} and right ${selectedRightId}`, 'error');

          setTimeout(() => {
            setWrongFlashLeftId(null);
            setWrongFlashRightId(null);
            setSelectedLeftId(null);
            setSelectedRightId(null);
          }, 600);
        }
      }
    }
  };

  const handleRightCardClick = (id) => {
    if (isFinished || matchedIds.has(id)) return;
    setWrongFlashLeftId(null);
    setWrongFlashRightId(null);

    if (selectedRightId === id) {
      setSelectedRightId(null);
      return;
    }

    if (isReviewMode) {
      if (selectedLeftId) {
        makeProposedMatch(selectedLeftId, id);
      } else {
        setSelectedRightId(id);
      }
    } else {
      setSelectedRightId(id);

      // Two-way match check
      if (selectedLeftId) {
        if (selectedLeftId === id) {
          const nextMatches = new Set(matchedIds);
          nextMatches.add(id);
          setMatchedIds(nextMatches);
          setSelectedLeftId(null);
          setSelectedRightId(null);
          onLogRef.current?.(`Correctly matched pair ID: ${id}`, 'success');

          // Scroll to the top of the container
          setTimeout(() => {
            containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 50);

          if (nextMatches.size === rawPairs.length) {
            setTimeout(() => submitMatching(false), 500);
          }
        } else {
          setWrongFlashLeftId(selectedLeftId);
          setWrongFlashRightId(id);
          setIncorrectAttempts(prev => ({
            ...prev,
            [selectedLeftId]: (prev[selectedLeftId] || 0) + 1
          }));
          onLogRef.current?.(`Incorrect match attempt between left ${selectedLeftId} and right ${id}`, 'error');

          setTimeout(() => {
            setWrongFlashLeftId(null);
            setWrongFlashRightId(null);
            setSelectedLeftId(null);
            setSelectedRightId(null);
          }, 600);
        }
      }
    }
  };

  const handleRequestHintClick = () => {
    const activeId = selectedLeftId || selectedRightId;
    if (!activeId || isFinished) return;
    const activePair = rawPairs.find(p => p.id === activeId);
    if (!activePair) return;

    const hp = getPairHintPenalty(activePair);
    if (hp > 0) {
      setConfirmingHintFor(activeId);
    } else {
      revealHintMatch(activeId);
    }
  };

  const revealHintMatch = (id) => {
    setHintsUsed(prev => ({ ...prev, [id]: true }));
    const nextMatches = new Set(matchedIds);
    nextMatches.add(id);
    setMatchedIds(nextMatches);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setConfirmingHintFor(null);
    onLogRef.current?.(`Hint used to match pair ID: ${id}`, 'warning');

    if (nextMatches.size === rawPairs.length) {
      setTimeout(() => submitMatching(false), 500);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (!hasStarted) {
    return (
      <div className="matching-start-panel">
        <div className="matching-start-icon-container">
          <svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm0 5.25h.007v.008H3.75V12zm0 5.25h.007v.008H3.75v-.008z" />
          </svg>
        </div>
        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '10px', color: 'var(--text)' }}>
          {title}
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.5, marginBottom: '24px', maxWidth: '400px' }}>
          Connect concepts in the left column with their matching definitions in the right column. 
          You have a time limit of <strong>{formatTime(timeLimit)}</strong>.
        </p>
        <Button 
          variant="primary" 
          size="lg" 
          onClick={handleStart} 
          style={{ 
            paddingLeft: '32px', 
            paddingRight: '32px', 
            borderRadius: '4px',
            background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
            border: 'none',
            boxShadow: '0 2px 10px rgba(99, 102, 241, 0.2)',
            fontWeight: 800,
            fontSize: '14.5px'
          }}
        >
          Start Activity
        </Button>
      </div>
    );
  }

  if (isFinished) {
    const scoreVal = currentPoints;
    const finalPct = maxPossibleScore > 0 ? (scoreVal / maxPossibleScore) : 0;
    const isPassed = finalPct >= 0.6;
    const isPerfect = finalPct === 1.0;
    const starsCount = finalPct >= 0.9 ? 3 : finalPct >= 0.6 ? 2 : 1;

    let totalHintsUsed = Object.values(hintsUsed).filter(Boolean).length;
    let totalIncorrectAttempts = Object.values(incorrectAttempts).reduce((a, b) => a + b, 0);

    const starsList = [];
    for (let i = 1; i <= 3; i++) {
      const active = i <= starsCount;
      starsList.push(
        <svg
          key={i}
          className={active ? "matching-star-animated" : ""}
          style={{ animationDelay: `${i * 0.15}s` }}
          width="28"
          height="28"
          fill={active ? "#F59E0B" : "none"}
          stroke={active ? "#F59E0B" : "var(--text-light)"}
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.15-.357.658-.357.808 0l1.902 4.512 4.887.432c.394.035.55.513.257.777l-3.642 3.287.971 4.792c.078.384-.336.685-.678.475l-4.225-2.617-4.225 2.617c-.342.21-.756-.091-.678-.475l.972-4.792-3.642-3.287c-.293-.264-.137-.742.257-.777l4.887-.432 1.902-4.512z" />
        </svg>
      );
    }

    return (
      <div className="matching-results-view-premium">
        {/* SVG Circular Score Dial */}
        <div className="matching-score-dial-container">
          <svg className="matching-score-dial-svg" viewBox="0 0 120 120">
            <circle className="matching-score-dial-bg" cx="60" cy="60" r="50" />
            <circle
              className="matching-score-dial-progress"
              cx="60"
              cy="60"
              r="50"
              strokeDasharray="314.16"
              strokeDashoffset={314.16 - (314.16 * finalPct)}
            />
          </svg>
          <div className="matching-score-dial-text">
            <span className="matching-score-dial-percentage">{Math.round(finalPct * 100)}%</span>
            <span className="matching-score-dial-fraction">{scoreVal} / {maxPossibleScore}</span>
          </div>
        </div>

        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px', color: 'var(--text)' }}>
          {isPerfect ? 'Perfect Matching!' : isPassed ? 'Pairs Matched!' : 'Try Again!'}
        </h2>
        
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          You scored <strong>{scoreVal}</strong> out of <strong>{maxPossibleScore}</strong> points.
        </p>

        <div className="matching-star-row-premium">
          {starsList}
        </div>

        <div className="matching-results-stats-premium">
          <div className="matching-stat-card-premium">
            <div className="matching-stat-card__val-premium">{matchedIds.size - totalHintsUsed} / {rawPairs.length}</div>
            <div className="matching-stat-card__lbl-premium">Manual Matches</div>
          </div>
          <div className="matching-stat-card-premium">
            <div className="matching-stat-card__val-premium" style={{ color: totalIncorrectAttempts > 0 ? 'var(--error)' : 'inherit' }}>
              {totalIncorrectAttempts}
            </div>
            <div className="matching-stat-card__lbl-premium">Mistakes</div>
          </div>
          <div className="matching-stat-card-premium">
            <div className="matching-stat-card__val-premium" style={{ color: totalHintsUsed > 0 ? 'var(--warning)' : 'inherit' }}>
              {totalHintsUsed}
            </div>
            <div className="matching-stat-card__lbl-premium">Hints Used</div>
          </div>
        </div>

        {/* XP / Star Badge */}
        <div style={{ 
          background: 'var(--white)', 
          border: '1px solid var(--border)', 
          borderRadius: '4px', 
          padding: '12px 20px', 
          display: 'inline-flex', 
          gap: '20px', 
          marginBottom: '24px'
        }}>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800, display: 'block', letterSpacing: '0.5px' }}>XP Earned</span>
            <strong style={{ fontSize: '15px', color: 'var(--warning)', fontWeight: 700 }}>+{Math.round(finalPct * maxXp)} XP</strong>
          </div>
          <div style={{ width: '1px', background: 'var(--border)' }}></div>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 800, display: 'block', letterSpacing: '0.5px' }}>Stars Received</span>
            <strong style={{ fontSize: '15px', color: '#F59E0B', fontWeight: 700 }}>{starsCount} â˜…</strong>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', width: '100%', maxWidth: '300px' }}>
          <Button variant="outline" onClick={initMatching} style={{ borderRadius: '4px', fontSize: '13px', flex: 1 }}>
            Restart
          </Button>
          <Button 
            variant="primary"
            onClick={() => onAdvanceRef.current?.()}
            style={{ 
              borderRadius: '4px',
              background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
              border: 'none',
              boxShadow: '0 2px 10px rgba(99, 102, 241, 0.2)',
              fontSize: '13px',
              fontWeight: 800,
              flex: 2
            }}
          >
            {autoAdvanceTimeLeft !== null ? `Continuing in ${autoAdvanceTimeLeft}s` : 'Continue â†’'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="matching-board">
      {/* Countdown HUD */}
      <div className="matching-hud-premium">
        <div className={`matching-hud-timer-container ${timeLeft <= 30 ? 'timer-critical' : ''}`}>
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {formatTime(timeLeft)}
        </div>
        <div className="matching-hud-progress-text">
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 01-1.242 7.244l-4.5 2.5a4.5 4.5 0 01-6.244-6.244l2.5-4.5a4.5 4.5 0 017.244-1.242M10.81 15.312a4.5 4.5 0 011.242-7.244l4.5-2.5a4.5 4.5 0 016.244 6.244l-2.5 4.5a4.5 4.5 0 01-7.244 1.242" />
          </svg>
          {matchedIds.size} / {rawPairs.length} Matched
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifySelf: 'end' }}>
          <button 
            onClick={handleToggleReviewMode}
            className={`matching-mode-toggle ${isReviewMode ? 'matching-mode-toggle--active' : ''}`}
            style={{
              fontSize: '10px',
              fontWeight: 800,
              padding: '4px 10px',
              borderRadius: '4px',
              border: '1px solid var(--border)',
              background: isReviewMode ? 'var(--accent)' : 'var(--white)',
              color: isReviewMode ? 'var(--white)' : 'var(--text)',
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              transition: 'all 0.2s ease',
              outline: 'none'
            }}
          >
            {isReviewMode ? "Review Mode" : "Instant Match"}
          </button>
          <div className="matching-hud-score-pill">
            <svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            Score: {currentPoints}
          </div>
        </div>
        <div 
          className="matching-hud__countdown-bar" 
          style={{ width: `${(timeLeft / timeLimit) * 100}%` }}
        />
      </div>

      <div className="matching-rows-container" ref={containerRef}>
        {orderedRows.map((row) => {
          const p = row.concept;
          const isLeftMatched = row.isMatched;
          const isLeftProposed = row.isProposed;
          const isLeftSelected = selectedLeftId === p.id;
          const isLeftIncorrect = wrongFlashLeftId === p.id || wrongFlashIds.has(p.id);

          const rightItem = row.definition;
          const isRightMatched = row.isMatched;
          const isRightProposed = row.isProposed;
          const isRightSelected = rightItem ? selectedRightId === rightItem.id : false;
          const isRightIncorrect = rightItem ? (wrongFlashRightId === rightItem.id || wrongFlashIds.has(rightItem.id)) : false;

          return (
            <div key={`row-${p.id}`} className="matching-row">
              {/* Left Card (Concept) */}
              <div
                className={`matching-card-premium matching-card-premium--concept ${
                  isLeftSelected ? 'matching-card--selected-left' : ''
                } ${
                  isLeftMatched ? 'matching-card--matched' : ''
                } ${
                  isLeftProposed ? 'matching-card--proposed' : ''
                } ${
                  isLeftIncorrect ? 'matching-card--incorrect' : ''
                }`}
                onClick={() => handleLeftCardClick(p.id)}
              >
                <div className="matching-card-body">
                  <span className="matching-card-type-pill">Concept</span>
                  <div className="matching-card__content-premium"><RichTextRenderer text={p.left} inline /></div>
                </div>
                {isLeftMatched && (
                  <span className="matching-card__badge-premium">
                    <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                )}
                {isLeftProposed && !wrongFlashIds.has(p.id) && (
                  <span className="matching-card__badge-premium" style={{ background: 'var(--accent)' }}>
                    <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                )}
                {isLeftIncorrect && wrongFlashIds.has(p.id) && (
                  <span className="matching-card__badge-premium" style={{ background: 'var(--error)' }}>
                    <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </span>
                )}
              </div>

              {/* Right Card (Definition) */}
              {rightItem ? (
                <div
                  className={`matching-card-premium matching-card-premium--definition ${
                    isRightSelected ? 'matching-card--selected-right' : ''
                  } ${
                    isRightMatched ? 'matching-card--matched' : ''
                  } ${
                    isRightProposed ? 'matching-card--proposed' : ''
                  } ${
                    isRightIncorrect ? 'matching-card--incorrect' : ''
                  }`}
                  onClick={() => handleRightCardClick(rightItem.id)}
                >
                  <div className="matching-card-body">
                    <span className="matching-card-type-pill">Definition</span>
                    <div className="matching-card__content-premium"><RichTextRenderer text={rightItem.right} inline /></div>
                  </div>
                  {isRightMatched && (
                    <span className="matching-card__badge-premium">
                      <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                  {isRightProposed && !wrongFlashIds.has(rightItem.id) && (
                    <span className="matching-card__badge-premium" style={{ background: 'var(--accent)' }}>
                      <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                        <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </span>
                  )}
                  {isRightIncorrect && wrongFlashIds.has(rightItem.id) && (
                    <span className="matching-card__badge-premium" style={{ background: 'var(--error)' }}>
                      <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </span>
                  )}
                </div>
              ) : (
                <div style={{ flex: 1, minHeight: '72px' }} />
              )}
            </div>
          );
        })}
      </div>

      <div className="matching-footer-actions-premium">
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm("Are you sure you want to restart? Your current progress will be lost.")) {
                initMatching();
                handleStart();
              }
            }}
            style={{ borderRadius: '4px', fontSize: '13px' }}
          >
            Reset Board
          </Button>

          {isReviewMode && Object.keys(proposedMatches).length > 0 && (
            <Button
              variant="primary"
              onClick={submitProposedMatches}
              style={{
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, var(--accent) 0%, #6366F1 100%)',
                border: 'none',
                boxShadow: '0 2px 8px rgba(99, 102, 241, 0.15)',
                color: 'var(--white)'
              }}
            >
              Submit Matches ({Object.keys(proposedMatches).length})
            </Button>
          )}
        </div>

        {(selectedLeftId || selectedRightId) && (
          <Button
            variant="ghost"
            onClick={handleRequestHintClick}
            style={{ borderRadius: '4px', fontSize: '13px', color: 'var(--warning)', background: 'rgba(217, 119, 6, 0.05)' }}
          >
            Need a hint?
          </Button>
        )}
      </div>

      {confirmingHintFor && (
        <div className="matching-hint-warning-premium">
          <div className="matching-hint-warning__text">
            Warning: Using a hint for this pair will deduct{" "}
            <strong>
              {(() => {
                const pair = rawPairs.find(p => p.id === confirmingHintFor);
                const hp = pair ? getPairHintPenalty(pair) : 0;
                return hp <= 1.0 ? `${hp * 100}%` : `${hp} points`;
              })()}
            </strong>{" "}
            from the score.
            {rawPairs.find(p => p.id === confirmingHintFor)?.hint && (
              <>
                <br />
                <span style={{ display: 'block', marginTop: '8px', color: 'var(--text)', fontStyle: 'italic' }}>
                  ðŸ’¡ Hint: "{rawPairs.find(p => p.id === confirmingHintFor)?.hint}"
                </span>
              </>
            )}
          </div>
          <div className="matching-hint-warning__buttons">
            <Button
              variant="outline"
              size="sm"
              onClick={() => revealHintMatch(confirmingHintFor)}
              style={{ borderColor: 'var(--warning)', color: 'var(--warning)', fontSize: '12px', borderRadius: '4px' }}
            >
              Reveal match &amp; apply deduction
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmingHintFor(null)}
              style={{ fontSize: '12px', borderRadius: '4px' }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// â”€â”€â”€ LearningView â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function LearningView() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    courses,
    isPro,
    upgradeToPro,
    chapterFiles,
    getChapterMetadata,
    fetchChapterHtmlContent,
  } = useCourseContext();

  const course = courses.find(c => c.id === id);
  const allChapters = useMemo(() => course ? flattenChapters(course.curriculum) : [], [course]);
  const { user } = useAuth();

  const {
    getCourseProgress, toggleChapterComplete, getCourseCompletionRate,
    resetCourseProgress, enrollInCourse,
    // v2 additions
    getChapterStars, getCourseXp,
    setChapterScore, setChapterStars, setChapterXp,
    toggleChapterBookmark,
    setLastActiveChapter,
  } = useProgress();

  useEffect(() => {
    if (id && enrollInCourse) {
      enrollInCourse(id);
    }
  }, [id, enrollInCourse]);

  const courseProgress = getCourseProgress(id);
  const completedIds = useMemo(() => new Set(courseProgress.completed || []), [courseProgress.completed]);

  // Find the last completed chapter for auto-resume
  const lastCompletedChapter = useMemo(() => {
    if (!courseProgress.completed || courseProgress.completed.length === 0) return null;
    // Find the last completed chapter in the curriculum order
    for (let i = allChapters.length - 1; i >= 0; i--) {
      if (completedIds.has(allChapters[i].id)) {
        return allChapters[i];
      }
    }
    return null;
  }, [allChapters, completedIds, courseProgress.completed]);

  const firstChapterId = allChapters[0]?.id;
  const urlChapterId = searchParams.get('ch');
  
  // Auto-resume: use last active chapter, or last completed chapter's next chapter
  const resumeChapterId = useMemo(() => {
    if (urlChapterId) return urlChapterId; // URL param takes precedence

    // 1. Prioritize last active chapter (database or localStorage fallback)
    const dbLastActive = courseProgress.last_active_chapter_id;
    const localLastActive = user ? localStorage.getItem(`strata_last_active_ch_${user.uid}_${id}`) : null;
    const lastActive = dbLastActive || localLastActive;
    if (lastActive && allChapters.some(c => c.id === lastActive)) {
      return lastActive;
    }

    // 2. Fallback to next chapter after last completed chapter
    if (lastCompletedChapter) {
      const lastIdx = allChapters.findIndex(c => c.id === lastCompletedChapter.id);
      const nextIdx = lastIdx + 1;
      if (nextIdx < allChapters.length) {
        return allChapters[nextIdx].id; // Resume at next chapter after last completed
      }
      return lastCompletedChapter.id; // Last chapter was completed, stay there
    }
    return firstChapterId; // No progress, start at beginning
  }, [urlChapterId, courseProgress.last_active_chapter_id, user, id, allChapters, lastCompletedChapter, firstChapterId]);

  const activeChapterId = urlChapterId || resumeChapterId;
  const [prevActiveChapterId, setPrevActiveChapterId] = useState(activeChapterId);

  // Track and save last active chapter
  useEffect(() => {
    if (id && activeChapterId && setLastActiveChapter) {
      setLastActiveChapter(id, activeChapterId);
    }
  }, [id, activeChapterId, setLastActiveChapter]);

  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resolvedUpload, setResolvedUpload] = useState(null);
  const [chapterHtmlLoading, setChapterHtmlLoading] = useState(false);
  const [chapterHtmlError, setChapterHtmlError] = useState(null);



  const progress = getCourseCompletionRate(course);

  const goToChapter = (chId) => {
    setSearchParams({ ch: chId });
    window.scrollTo(0, 0);
  };

  const [expandedChapters, setExpandedChapters] = useState({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleChapter = (chId) => {
    setExpandedChapters(prev => ({ ...prev, [chId]: !prev[chId] }));
  };

  // Find active chapter
  const activeChapter = allChapters.find(c => c.id === activeChapterId) || allChapters[0];
  const activeIdx = allChapters.findIndex(c => c.id === activeChapter?.id);
  const nextChapter = activeIdx < allChapters.length - 1 ? allChapters[activeIdx + 1] : null;

  // â”€â”€â”€ Module Monitor State & Refs â”€â”€â”€
  const moduleIframeRef = useRef(null);
  const [logs, setLogs] = useState([]);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('idle');
  const [activeConsoleTab, setActiveConsoleTab] = useState('logs');
  const [commandType, setCommandType] = useState('hint');
  const [commandPayload, setCommandPayload] = useState('');
  const [quizToast, setQuizToast] = useState(null);       // { score, points, max, type: 'score'|'xp'|'stars' }
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  // v2 additions
  const [moduleProgress, setModuleProgress] = useState(null);   // { step, total }
  const [moduleError, setModuleError] = useState(null);          // { code, message }
  const [logFilter, setLogFilter] = useState('all');             // 'all'|'in'|'out'|'system'
  const [expandedLog, setExpandedLog] = useState(null);          // index of expanded log entry
  const [moduleVersion, setModuleVersion] = useState(null);

  // â”€â”€ Look up maxXp for the active chapter from curriculum â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const activeChapterMaxXp = useMemo(() => {
    if (!course || !activeChapter) return 100;
    for (const mod of (course.curriculum || [])) {
      for (const item of (mod.items || [])) {
        if (item.id === activeChapter.id) return item.maxXp ?? 100;
        for (const sub of (item.subItems || [])) {
          if (sub.id === activeChapter.id) return sub.maxXp ?? 100;
        }
      }
    }
    return 100;
  }, [course, activeChapter]);

  const handleModuleMessage = useCallback((type, payload) => {
    const timestamp = new Date().toLocaleTimeString();

    // Append to rolling log (capped at 200)
    const logEntry = (t, p, dir, lvl) => ({ time: timestamp, type: t, payload: p, direction: dir, level: lvl });
    setLogs(prev => [...prev.slice(-199), logEntry(type, payload, 'in', null)]);

    if (type === 'ready') {
      const mv = payload?.moduleVersion || null;
      setModuleVersion(mv);
      setConnectionStatus('connected');
      if (moduleIframeRef.current) {
        const userContext = { name: 'Demo Student', role: 'learner' };
        const initPayload = {
          courseId: id,
          chapterId: activeChapter?.id,
          chapterTitle: activeChapter?.title,
          maxXp: activeChapterMaxXp,
          strataVersion: STRATA_VERSION,
          user: userContext,
        };
        moduleIframeRef.current.sendMessage('init', initPayload);
        setLogs(prev => [...prev.slice(-199), logEntry('init', initPayload, 'out', null)]);
        // Version mismatch warning
        if (mv && mv !== STRATA_VERSION) {
          setLogs(prev => [...prev.slice(-199), {
            time: new Date().toLocaleTimeString(),
            type: 'SYSTEM',
            payload: { message: `Version mismatch: host=${STRATA_VERSION}, module=${mv}. Some features may be unavailable.` },
            direction: 'system', level: 'warning'
          }]);
        }
      }

    } else if (type === 'complete') {
      toggleChapterComplete(id, activeChapter.id, activeChapterMaxXp);
      setLogs(prev => [...prev.slice(-199), {
        time: new Date().toLocaleTimeString(),
        type: 'SYSTEM',
        payload: { message: `Chapter '${activeChapter?.title}' marked complete by module` },
        direction: 'system', level: 'success'
      }]);

    } else if (type === 'score') {
      const scorePct = Math.round((payload.score / (payload.maxScore || 100)) * 100);
      setChapterScore(id, activeChapter.id, payload.score, payload.maxScore || 100);
      setQuizToast({ type: 'score', score: scorePct, points: payload.score, max: payload.maxScore || 100 });
      setTimeout(() => setQuizToast(null), 4500);

    } else if (type === 'xp') {
      const earned = Math.max(0, payload.earned || 0);
      const max    = payload.max ?? activeChapterMaxXp;
      setChapterXp(id, activeChapter.id, earned, max);
      setQuizToast({ type: 'xp', earned, max });
      setTimeout(() => setQuizToast(null), 4500);

    } else if (type === 'stars') {
      const count = Math.max(1, Math.min(3, Math.round(payload.count || 1)));
      setChapterStars(id, activeChapter.id, count);
      setQuizToast({ type: 'stars', count });
      setTimeout(() => setQuizToast(null), 4500);

    } else if (type === 'progress') {
      setModuleProgress({ step: payload.step, total: payload.total });

    } else if (type === 'error') {
      setModuleError({ code: payload.code, message: payload.message });
      setLogs(prev => [...prev.slice(-199), logEntry(`ERROR:${payload.code}`, payload.message, 'in', 'error')]);

    } else if (type === 'interaction') {
      setLogs(prev => [...prev.slice(-199), logEntry('TRACK', payload, 'in', 'info')]);

    } else if (type === 'requestHint') {
      // Auto-send hint back
      if (moduleIframeRef.current) {
        moduleIframeRef.current.sendMessage('hint', { timestamp: Date.now() });
        setLogs(prev => [...prev.slice(-199), logEntry('hint', { auto: true }, 'out', null)]);
      }

    } else if (type === 'bookmark') {
      if (activeChapter && id) toggleChapterBookmark(id, activeChapter.id);
      setLogs(prev => [...prev.slice(-199), {
        time: new Date().toLocaleTimeString(),
        type: 'SYSTEM',
        payload: { message: `Bookmark set: "${payload.label}" on chapter '${activeChapter?.title}'` },
        direction: 'system', level: 'info'
      }]);

    } else if (type === 'log') {
      setLogs(prev => [...prev.slice(-199), {
        time: timestamp,
        type: `LOG:${(payload.type || 'info').toUpperCase()}`,
        payload: payload.message,
        direction: 'in',
        level: payload.type || 'info'
      }]);
    }
  }, [id, activeChapter, activeChapterMaxXp, toggleChapterComplete, setChapterScore, setChapterXp, setChapterStars, toggleChapterBookmark]);

  // Adjust state during rendering when activeChapterId changes
  if (activeChapterId !== prevActiveChapterId) {
    setPrevActiveChapterId(activeChapterId);
    setConnectionStatus('idle');
    setLogs([]);
    setModuleProgress(null);
    setModuleError(null);
    setModuleVersion(null);
    setExpandedLog(null);

    let parentChapterId = null;
    if (activeChapter?.parentId) {
      parentChapterId = activeChapter.parentId;
    } else if (activeChapter?.subItems && activeChapter.subItems.length > 0) {
      parentChapterId = activeChapter.id;
    }
    if (parentChapterId) {
      setExpandedChapters({ [parentChapterId]: true });
    } else {
      setExpandedChapters({});
    }
  }

  const handleChapterClick = (item) => {
    const isLocked = !isPro && item.locked;
    if (isLocked) {
      setShowCheckoutModal(true);
    } else {
      goToChapter(item.id);
    }
  };

  const sidebarModules = useMemo(() => {
    return course ? buildSidebarModules(course.curriculum, completedIds, activeChapter?.id, isPro) : [];
  }, [course, completedIds, activeChapter?.id, isPro]);

  const chapterMeta = activeChapter && course
    ? getChapterMetadata(activeChapter.id, course.id)
    : null;
  const hasUploadedModule = hasChapterContent(chapterMeta);

  useEffect(() => {
    let cancelled = false;

    if (!chapterMeta || !course || !activeChapter) {
      const timer = setTimeout(() => {
        if (!cancelled) {
          setResolvedUpload(null);
          setChapterHtmlLoading(false);
          setChapterHtmlError(null);
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }

    if (chapterMeta.html) {
      const timer = setTimeout(() => {
        if (!cancelled) {
          setResolvedUpload({ ...chapterMeta, html: chapterMeta.html });
          setChapterHtmlLoading(false);
          setChapterHtmlError(null);
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }

    if (!chapterMeta.storageKey) {
      const timer = setTimeout(() => {
        if (!cancelled) {
          setResolvedUpload(null);
          setChapterHtmlLoading(false);
          setChapterHtmlError(null);
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }

    const timer = setTimeout(() => {
      if (!cancelled) {
        setChapterHtmlLoading(true);
        setChapterHtmlError(null);
      }
    }, 0);

    fetchChapterHtmlContent(activeChapter.id, course.id)
      .then((result) => {
        if (!cancelled) {
          setResolvedUpload(result);
          setChapterHtmlLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChapterHtmlError(err?.message || 'Failed to load chapter content');
          setResolvedUpload(null);
          setChapterHtmlLoading(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    activeChapter,
    course,
    chapterMeta,
    fetchChapterHtmlContent,
  ]);


  const uploadedFile = resolvedUpload;

  const parsedQuiz = useMemo(() => {
    if (!uploadedFile?.html) return null;
    try {
      const json = JSON.parse(uploadedFile.html);
      if (json && json.type === 'quiz') return json;
    } catch {
      return null;
    }
    return null;
  }, [uploadedFile]);

  const parsedMatching = useMemo(() => {
    if (!uploadedFile?.html) return null;
    try {
      const json = JSON.parse(uploadedFile.html);
      if (json && json.type === 'matching') return json;
    } catch {
      return null;
    }
    return null;
  }, [uploadedFile]);

  const parsedDocument = useMemo(() => {
    if (!uploadedFile?.html) return null;
    try {
      const json = JSON.parse(uploadedFile.html);
      if (json && json.type === 'document') return json;
    } catch {
      return null;
    }
    return null;
  }, [uploadedFile]);

  if (!course) {
    return (
      <div className="screen active learning-page-screen">
        <div className="not-found-page">
          <h2>Course not found</h2>
          <Button variant="primary" onClick={() => navigate('/explore')} style={{ marginTop: '20px' }}>â† Browse courses</Button>
        </div>
      </div>
    );
  }

  // Progress percentage is calculated by getCourseCompletionRate above

  const markComplete = async () => {
    await toggleChapterComplete(id, activeChapter.id, activeChapterMaxXp);
    if (nextChapter) {
      const nextIsLocked = !isPro && nextChapter.locked;
      if (nextIsLocked) {
        setShowCheckoutModal(true);
      } else {
        goToChapter(nextChapter.id);
      }
    }
  };

  const handleResetCourse = async () => {
    await resetCourseProgress(id);
    setShowResetModal(false);
    // Navigate to first chapter after reset
    goToChapter(firstChapterId);
  };


  const isExternalIframe = hasUploadedModule && !parsedQuiz && !parsedMatching && !parsedDocument;

  const legacyContent = course.learningContent?.[activeChapter?.id];
  const staticContent = legacyContent?.body
    ? legacyContent
    : {
        moduleLabel: activeChapter?.moduleNum
          ? `${activeChapter.moduleNum} Â· ${activeChapter.moduleTitle || 'Overview'}`
          : 'Module',
        title: activeChapter?.title || 'Chapter',
        body: `<div style="padding: 60px 20px; text-align: center; color: var(--text-muted);">
      <p>No content available for this chapter yet.</p>
      <p style="font-size: 13px; margin-top: 8px;">Upload HTML content in the Course Editor to add learning material.</p>
    </div>`,
      };

  const isCompleted = activeChapter ? completedIds.has(activeChapter.id) : false;

  return (
    <div className={`screen active learning-page-screen ${parsedDocument ? 'sds-document-active' : ''}`} style={{ position: 'relative', overflowX: 'hidden' }}>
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

      <div className={`learn-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* â”€â”€ Sidebar â”€â”€ */}
        <aside className="learn-sidebar" style={{ position: 'relative' }}>
          <div className="corner-bracket top-left"></div>
          <div className="corner-bracket top-right"></div>
          <div className="corner-bracket bottom-left"></div>
          <div className="corner-bracket bottom-right"></div>
          <div className="ls-header">
            <div className="ls-header-top">
              <div className="ls-course-name">{course.title}</div>
              <button
                className="ls-collapse-btn"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {sidebarCollapsed ? (
                    <>
                      <polyline points="9 18 15 12 9 6" />
                    </>
                  ) : (
                    <>
                      <polyline points="15 18 9 12 15 6" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            <div className="ls-progress-row">
              <div className="progress-track" style={{ flex: 1 }}>
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
              </div>
              <span className="ls-pct">{progress}%</span>
            </div>
            {/* Course XP pill */}
            {(() => { const { earned, max } = getCourseXp(id, course); return max > 0 ? (
              <div className="ls-xp-row">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="#F59E0B" stroke="none"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
                <span className="ls-xp-text">{earned} <span style={{opacity:.55}}>/ {max} XP</span></span>
              </div>
            ) : null; })()}
            {progress > 0 && (
              <button
                className="ls-reset-btn"
                onClick={() => setShowResetModal(true)}
                style={{
                  marginTop: '8px',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: '4px 0'
                }}
              >
                Reset progress
              </button>
            )}
          </div>

          <div className="ls-list">
            {sidebarModules.map(mod => {
              const doneCount = mod.sidebarItems.filter(i => i.done).length;
              const totalCount = mod.sidebarItems.length;
              return (
                <div className="ls-module" key={mod.id}>
                  <div className="ls-module-header">
                    <span>{mod.num} Â· {mod.title.split(':')[0].trim()}</span>
                    <span>{doneCount} / {totalCount}</span>
                  </div>
                  {mod.sidebarItems.map(item => {
                    const hasUpload = course
                      ? hasChapterContent(chapterFiles[item.id] || course.learningContent?.[item.id])
                      : false;
                    const isLocked = item.locked;
                    if (item.isParent) {
                      const isExpanded = !!expandedChapters[item.id];
                      return (
                        <div key={item.id}>
                          <div
                            id={`sidebar-chapter-${item.id}`}
                            className={`ls-chapter ${item.done ? 'done' : ''} ${item.active ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                            style={{ fontWeight: 600, cursor: 'pointer' }}
                            onClick={() => toggleChapter(item.id)}
                          >
                            <div className="ls-icon-box">
                              {isLocked ? (
                                <StatusIcon type="locked" className="icon-locked" />
                              ) : isExpanded ? (
                                <StatusIcon type="expanded" className="icon-expanded" />
                              ) : (
                                <StatusIcon type="collapsed" className="icon-collapsed" />
                              )}
                            </div>
                            {item.title}
                            {item.done && (
                              <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', color: 'var(--success)' }}>
                                <StatusIcon type="completed" />
                              </span>
                            )}
                          </div>
                          {isExpanded && mod.sidebarItems
                            .filter(sub => sub.isSubChapter && sub.parentId === item.id)
                            .map(sub => {
                              const subIsLocked = sub.locked;
                              const subHasUpload = course
                                ? hasChapterContent(chapterFiles[sub.id] || course.learningContent?.[sub.id])
                                : false;
                              return (
                                <div
                                  key={sub.id}
                                  id={`sidebar-sub-${sub.id}`}
                                  className={`ls-sub-chapter ${sub.done ? 'done' : ''} ${sub.active ? 'active' : ''} ${subIsLocked ? 'locked' : ''}`}
                                  onClick={() => handleChapterClick(sub)}
                                >
                                  <div className={`ls-status-box ${sub.done ? 'done' : ''} ${sub.active ? 'active' : ''} ${subIsLocked ? 'locked' : ''}`}>
                                    {subIsLocked ? (
                                      <StatusIcon type="locked" />
                                    ) : sub.done ? (
                                      <StatusIcon type="completed" />
                                    ) : sub.active ? (
                                      <StatusIcon type="active" />
                                    ) : null}
                                  </div>
                                  <span style={{ flex: 1 }}>{sub.title}</span>
                                  {subHasUpload && <span className="html-badge-dot" title="HTML module uploaded"></span>}
                                  {sub.done && getChapterStars(id, sub.id) > 0 && (
                                    <StarRating stars={getChapterStars(id, sub.id)} size={9} />
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      );
                    }
                    if (item.isSubChapter) {
                      return null;
                    }
                    return (
                      <div
                        key={item.id}
                        id={`sidebar-chapter-${item.id}`}
                        className={`ls-chapter ${item.done ? 'done' : ''} ${item.active ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                        onClick={() => handleChapterClick(item)}
                      >
                        <div className={`ls-status-box ${item.done ? 'done' : ''} ${item.active ? 'active' : ''} ${isLocked ? 'locked' : ''}`}>
                          {isLocked ? (
                            <StatusIcon type="locked" />
                          ) : item.done ? (
                            <StatusIcon type="completed" />
                          ) : item.active ? (
                            <StatusIcon type="active" />
                          ) : null}
                        </div>
                        <span style={{ flex: 1 }}>{item.title}</span>
                        {hasUpload && <span className="html-badge-dot" title="HTML module uploaded"></span>}
                        {item.done && getChapterStars(id, item.id) > 0 && (
                          <StarRating stars={getChapterStars(id, item.id)} size={9} />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        {/* â”€â”€ Main Content â”€â”€ */}
        <div className="learn-main">
          {sidebarCollapsed && (
            <button
              className="ls-expand-btn"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}
            <div className={`learn-viewport ${isExternalIframe ? 'iframe-full-width' : ''} ${parsedDocument ? 'sds-viewport-override' : ''}`}>
              {/* Drifting background glow blobs */}
              <div className="learn-bg-glow learn-glow-1"></div>
              <div className="learn-bg-glow learn-glow-2"></div>

              <div 
                className={`learn-card ${isExternalIframe ? 'full-width-iframe' : ''} ${parsedDocument ? 'sds-document-card-override' : ''}`} 
                style={{ 
                  position: 'relative',
                  ...((parsedQuiz || parsedMatching || parsedDocument) ? { padding: '24px 32px' } : {})
                }}
              >
                {!isExternalIframe && !parsedDocument && (
                  <>
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>
                  </>
                )}
                {!isExternalIframe && !parsedQuiz && !parsedMatching && !parsedDocument && (
                  <div className="lc-header-area">
                    <div className="lc-label">{staticContent.moduleLabel}</div>
                    <h1 className="lc-title">{staticContent.title}</h1>
                  </div>
                )}
 
               {chapterHtmlLoading && (
                 <div className="lc-body" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                   <p>Loading module contentâ€¦</p>
                 </div>
               )}
               {chapterHtmlError && !chapterHtmlLoading && (
                 <div className="module-error-banner" style={{ margin: '16px' }}>
                   <span>{chapterHtmlError}</span>
                 </div>
               )}
               {!chapterHtmlLoading && (
                 isExternalIframe ? (
                   <div className="lc-iframe-wrapper">
                     {/* Module progress bar */}
                     {moduleProgress && (
                       <div className="module-progress-bar-wrap">
                         <div className="module-progress-bar-track">
                           <div
                             className="module-progress-bar-fill"
                             style={{ width: `${Math.min(100, Math.round((moduleProgress.step / moduleProgress.total) * 100))}%` }}
                           />
                         </div>
                         <span className="module-progress-bar-label">
                           Step {moduleProgress.step} of {moduleProgress.total}
                         </span>
                       </div>
                     )}
                     {uploadedFile?.html && (
                       <HtmlIframe
                         ref={moduleIframeRef}
                         html={uploadedFile.html}
                         title={staticContent.title || activeChapter?.title || 'Chapter'}
                         onMessage={handleModuleMessage}
                       />
                     )}
                     {moduleError && (
                       <div className="module-error-banner">
                         <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                           <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                         </svg>
                         <span><strong>{moduleError.code}:</strong> {moduleError.message}</span>
                         <button className="module-error-close" onClick={() => setModuleError(null)}>âœ•</button>
                       </div>
                     )}
                   </div>
                 ) : parsedQuiz ? (
                   <div className="lc-body">
                     <QuizRenderer 
                       quizData={parsedQuiz}
                       maxXp={activeChapterMaxXp}
                       onComplete={() => {
                         toggleChapterComplete(id, activeChapter.id, 0);
                         setLogs(prev => [...prev.slice(-199), {
                           time: new Date().toLocaleTimeString(),
                           type: 'SYSTEM',
                           payload: { message: `Chapter '${activeChapter?.title}' marked complete by quiz` },
                           direction: 'system', level: 'success'
                         }]);
                       }}
                       onAdvance={() => {
                         if (nextChapter) {
                           const nextIsLocked = !isPro && nextChapter.locked;
                           if (nextIsLocked) {
                             setShowCheckoutModal(true);
                           } else {
                             goToChapter(nextChapter.id);
                           }
                         } else {
                           navigate(`/course/${course.id}`);
                         }
                       }}
                       onScore={(score, maxScore) => {
                         const scorePct = Math.round((score / maxScore) * 100);
                         setChapterScore(id, activeChapter.id, score, maxScore);
                         setQuizToast({ type: 'score', score: scorePct, points: score, max: maxScore });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onXp={(earned, max) => {
                         setChapterXp(id, activeChapter.id, earned, max);
                         setQuizToast({ type: 'xp', earned, max });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onStars={(count) => {
                         setChapterStars(id, activeChapter.id, count);
                         setQuizToast({ type: 'stars', count });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onLog={(message, type) => {
                         setLogs(prev => [...prev.slice(-199), {
                           time: new Date().toLocaleTimeString(),
                           type: `LOG:${type.toUpperCase()}`,
                           payload: message,
                           direction: 'in',
                           level: type
                         }]);
                       }}
                     />
                   </div>
                 ) : parsedMatching ? (
                   <div className="lc-body">
                     <MatchingRenderer
                       matchingData={parsedMatching}
                       maxXp={activeChapterMaxXp}
                       onComplete={() => {
                         toggleChapterComplete(id, activeChapter.id, 0);
                         setLogs(prev => [...prev.slice(-199), {
                           time: new Date().toLocaleTimeString(),
                           type: 'SYSTEM',
                           payload: { message: `Chapter '${activeChapter?.title}' marked complete by matching` },
                           direction: 'system', level: 'success'
                         }]);
                       }}
                       onAdvance={() => {
                         if (nextChapter) {
                           const nextIsLocked = !isPro && nextChapter.locked;
                           if (nextIsLocked) {
                             setShowCheckoutModal(true);
                           } else {
                             goToChapter(nextChapter.id);
                           }
                         } else {
                           navigate(`/course/${course.id}`);
                         }
                       }}
                       onScore={(score, maxScore) => {
                         const scorePct = Math.round((score / maxScore) * 100);
                         setChapterScore(id, activeChapter.id, score, maxScore);
                         setQuizToast({ type: 'score', score: scorePct, points: score, max: maxScore });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onXp={(earned, max) => {
                         setChapterXp(id, activeChapter.id, earned, max);
                         setQuizToast({ type: 'xp', earned, max });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onStars={(count) => {
                         setChapterStars(id, activeChapter.id, count);
                         setQuizToast({ type: 'stars', count });
                         setTimeout(() => setQuizToast(null), 4500);
                       }}
                       onLog={(message, type) => {
                         setLogs(prev => [...prev.slice(-199), {
                           time: new Date().toLocaleTimeString(),
                           type: `LOG:${type.toUpperCase()}`,
                           payload: message,
                           direction: 'in',
                           level: type
                         }]);
                       }}
                     />
                   </div>
                  ) : parsedDocument ? (
                    <div className="lc-body">
                      <ErrorBoundary context="document">
                        <DocumentRenderer
                          documentData={parsedDocument}
                          creatorId={course?.creatorId}
                          renderQuiz={(quizData, onComplete, onAdvance, onScore, onXp, onStars, maxXp, onLog) => (
                            <QuizRenderer
                              quizData={quizData}
                              onComplete={onComplete}
                              onAdvance={onAdvance}
                              onScore={onScore}
                              onXp={onXp}
                              onStars={onStars}
                              maxXp={maxXp}
                              onLog={onLog}
                            />
                          )}
                          renderMatching={(matchingData, onComplete, onAdvance, onScore, onXp, onStars, maxXp, onLog) => (
                            <MatchingRenderer
                              matchingData={matchingData}
                              onComplete={onComplete}
                              onAdvance={onAdvance}
                              onScore={onScore}
                              onXp={onXp}
                              onStars={onStars}
                              maxXp={maxXp}
                              onLog={onLog}
                            />
                          )}
                          onWidgetProgress={(widgetId, isDone, scoreData) => {
                            if (isDone) {
                              const earned = scoreData ? Math.round((scoreData.score / scoreData.maxScore) * 10) : 10;
                              setChapterXp(id, activeChapter.id, earned, activeChapterMaxXp);
                              setQuizToast({ type: 'xp', earned, max: activeChapterMaxXp });
                              setTimeout(() => setQuizToast(null), 4500);
                            }
                          }}
                          onLog={(message, type) => {
                            setLogs(prev => [...prev.slice(-199), {
                              time: new Date().toLocaleTimeString(),
                              type: `LOG:${type.toUpperCase()}`,
                              payload: message,
                              direction: 'in',
                              level: type
                            }]);
                          }}
                        />
                      </ErrorBoundary>
                    </div>
                 ) : (
                   <div
                     className="lc-body"
                     dangerouslySetInnerHTML={{
                       __html: DOMPurify.sanitize(
                         staticContent.body
                           .replace(/<pre><code>/g, '<div class="code-block">')
                           .replace(/<\/code><\/pre>/g, '</div>')
                       )
                     }}
                   />
                 )
               )}
 
               <div className="lc-footer">
                 {isCompleted ? (
                   <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                     <span style={{ fontSize: '13px', color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                       <StatusIcon type="completed" className="success-icon" /> Completed
                     </span>
                     {nextChapter && (
                       <Button
                         variant="primary"
                         size="lg"
                         id="continue-btn"
                         onClick={() => {
                           const nextIsLocked = !isPro && nextChapter.locked;
                           if (nextIsLocked) {
                             setShowCheckoutModal(true);
                           } else {
                             goToChapter(nextChapter.id);
                           }
                         }}
                       >Continue â†’</Button>
                     )}
                     {!nextChapter && (
                       <Button variant="outline" size="lg" onClick={() => navigate(`/course/${course.id}`)}>
                         Back to course
                       </Button>
                     )}
                   </div>
                 ) : parsedQuiz ? (
                   /* â”€â”€ Native quiz is active: complete by finishing the quiz â”€â”€ */
                   <div className="lc-footer-module-hint">
                     <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                       <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                     </svg>
                     <span>Complete the quiz above to unlock the next lesson.</span>
                   </div>
                 ) : parsedMatching ? (
                   /* â”€â”€ Native matching is active: complete by matching columns â”€â”€ */
                   <div className="lc-footer-module-hint">
                     <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                       <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                     </svg>
                     <span>Complete the matching activity above to unlock the next lesson.</span>
                   </div>
                ) : isExternalIframe ? (
                  /* â”€â”€ HTML module is active: completion is driven ONLY by Strata.complete() â”€â”€ */
                  <div className="lc-footer-module-hint">
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round"
                        d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25
                           M6 20.25h12 A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018
                           3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
                    </svg>
                    <span>Complete the interactive exercise above to unlock the next lesson.</span>
                  </div>
                ) : (
                  /* â”€â”€ Static text chapter: manual mark-complete is allowed â”€â”€ */
                  <Button
                    variant="primary"
                    size="lg"
                    id="mark-complete-btn"
                    onClick={markComplete}
                  >
                    Mark complete &amp; continue â†’
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* â”€â”€ Collapsible Developer Console â”€â”€ */}
            {isExternalIframe && (
              <div className="module-console" style={{ height: consoleOpen ? '310px' : '45px' }}>
                <div
                  className="module-console-header"
                  onClick={() => setConsoleOpen(!consoleOpen)}
                >
                  <div className="mc-title-group">
                    <div className="mc-title">
                      <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
                      </svg>
                      <span>Module Monitor</span>
                      {moduleVersion && <span className="mc-version-badge">v{moduleVersion}</span>}
                    </div>
                    <div className="mc-status-badge">
                      <span className={`mc-status-dot ${connectionStatus}`} />
                      <span>{connectionStatus === 'connected' ? `Connected Â· Strata v${STRATA_VERSION}` : 'Waiting for connection...'}</span>
                    </div>
                  </div>

                  <div className="mc-actions" onClick={e => e.stopPropagation()}>
                    {/* Export logs */}
                    {logs.length > 0 && (
                      <button
                        className="mc-btn-icon"
                        title="Export logs as JSON"
                        onClick={() => {
                          const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url; a.download = `strata-log-${Date.now()}.json`; a.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                      </button>
                    )}
                    <button
                      className="mc-btn-icon"
                      title="Clear Log Stream"
                      onClick={() => { setLogs([]); setExpandedLog(null); }}
                    >
                      <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                    <button
                      className="mc-btn-icon"
                      title={consoleOpen ? 'Collapse Panel' : 'Expand Panel'}
                      onClick={() => setConsoleOpen(!consoleOpen)}
                    >
                      <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ transform: consoleOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                      </svg>
                    </button>
                  </div>
                </div>

                {consoleOpen && (
                  <div className="module-console-body">
                    {/* Left Column: Live Logs */}
                    <div className="mc-log-pane">
                      <div className="mc-log-header">
                        <span>LIVE EVENT LOG</span>
                        {/* Filter chips */}
                        <div className="mc-filter-row">
                          {['all','in','out','system'].map(f => (
                            <button key={f} className={`mc-filter-chip ${logFilter === f ? 'active' : ''}`}
                              onClick={() => setLogFilter(f)}>{f.toUpperCase()}</button>
                          ))}
                          <span style={{ marginLeft: 'auto', opacity: .6, fontSize: '10px' }}>{logs.length}</span>
                        </div>
                      </div>
                      <div className="mc-log-list">
                        {logs.filter(l => logFilter === 'all' || l.direction === logFilter).length === 0 ? (
                          <div className="mc-empty-logs">
                            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.375M9 18h3.375m-6.75-6H4.5M4.5 6a3 3 0 00-3 3v10.5a3 3 0 003 3h15a3 3 0 003-3V9a3 3 0 00-3-3h-15z" />
                            </svg>
                            <span style={{ fontSize: '11px' }}>No messages. Interact with the module.</span>
                          </div>
                        ) : (
                          logs
                            .filter(l => logFilter === 'all' || l.direction === logFilter)
                            .map((log, index) => (
                              <div
                                className={`mc-log-item ${log.level ? `level-${log.level}` : ''} ${expandedLog === index ? 'expanded' : ''}`}
                                key={index}
                                onClick={() => setExpandedLog(expandedLog === index ? null : index)}
                              >
                                <span className="mc-log-time">[{log.time}]</span>
                                {log.direction !== 'system' && (
                                  <span className={`mc-log-direction ${log.direction}`}>
                                    {log.direction === 'in' ? 'â—€ IN' : 'â–¶ OUT'}
                                  </span>
                                )}
                                {log.direction === 'system' && (
                                  <span className="mc-log-direction" style={{ color: log.level === 'warning' ? 'var(--warning)' : 'var(--success)' }}>â—† SYS</span>
                                )}
                                <span className="mc-log-type">{log.type}:</span>
                                <span className="mc-log-payload">
                                  {expandedLog === index
                                    ? (typeof log.payload === 'object'
                                        ? JSON.stringify(log.payload, null, 2)
                                        : log.payload)
                                    : (typeof log.payload === 'object'
                                        ? JSON.stringify(log.payload)
                                        : String(log.payload).slice(0, 80))}
                                </span>
                              </div>
                            ))
                        )}
                      </div>
                    </div>

                    {/* Right Column: Controls & Integration Guide */}
                    <div className="mc-control-pane">
                      <div className="mc-tabs">
                        <button 
                          className={`mc-tab ${activeConsoleTab === 'logs' ? 'active' : ''}`}
                          onClick={() => setActiveConsoleTab('logs')}
                        >
                          Controller
                        </button>
                        <button 
                          className={`mc-tab ${activeConsoleTab === 'guide' ? 'active' : ''}`}
                          onClick={() => setActiveConsoleTab('guide')}
                        >
                          Developer Guide
                        </button>
                      </div>

                      <div className="mc-tab-content">
                        {activeConsoleTab === 'logs' && (
                          <>
                            <div className="mc-form-group">
                              <label className="mc-form-label">Command Type</label>
                              <select 
                                className="mc-select"
                                value={commandType}
                                onChange={e => setCommandType(e.target.value)}
                              >
                                <option value="hint">hint (Show dynamic suggestion)</option>
                                <option value="reset">reset (Restore initial state)</option>
                                <option value="custom">custom (Send generic text payload)</option>
                              </select>
                            </div>
                            
                            {commandType === 'custom' && (
                              <div className="mc-form-group">
                                <label className="mc-form-label">Custom Payload</label>
                                <input 
                                  type="text"
                                  className="mc-input"
                                  placeholder='e.g., {"reveal": true}'
                                  value={commandPayload}
                                  onChange={e => setCommandPayload(e.target.value)}
                                />
                              </div>
                            )}

                            <Button 
                              variant="primary" 
                              size="md"
                              disabled={connectionStatus !== 'connected'}
                              onClick={() => {
                                if (moduleIframeRef.current) {
                                  let payload = {};
                                  if (commandType === 'custom') {
                                    try {
                                      payload = JSON.parse(commandPayload);
                                    } catch {
                                      payload = commandPayload;
                                    }
                                  } else {
                                    payload = { timestamp: Date.now() };
                                  }
                                  moduleIframeRef.current.sendMessage(commandType, payload);
                                  setLogs(prev => [...prev.slice(-99), {
                                    time: new Date().toLocaleTimeString(),
                                    type: commandType,
                                    payload: payload,
                                    direction: 'out'
                                  }]);
                                }
                              }}
                            >
                              Send Command to Module
                            </Button>
                          </>
                        )}

                        {activeConsoleTab === 'guide' && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                              Interact with the host from your HTML file using the global <code>Strata</code> API:
                            </p>
                            <div className="mc-doc-snippet">
                              {"// Mark chapter completed\nStrata.complete();\n\n// Send scored progress\nStrata.score(80, 100);\n\n// Send warning/success logs\nStrata.log('Database connected', 'success');\n\n// Listen for host commands\nStrata.onMessage((type, payload) => {\n  console.log(type, payload);\n});"}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '6px' }}>
                              <a 
                                href="/interactive-module-template.html" 
                                download="interactive-module-template.html"
                                style={{ 
                                  fontSize: '11.5px', 
                                  color: 'var(--accent)', 
                                  textDecoration: 'underline', 
                                  fontWeight: 600,
                                  display: 'inline-block' 
                                }}
                              >
                                ðŸ“¥ Download Sample Template File
                              </a>
                              <button
                                onClick={() => setShowGuideModal(true)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--accent)',
                                  textDecoration: 'underline',
                                  fontWeight: 600,
                                  fontSize: '11.5px',
                                  cursor: 'pointer',
                                  padding: 0,
                                  display: 'inline-block'
                                }}
                              >
                                ðŸ“– Open Creator Guide & AI Prompt
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        {/* â”€â”€ Floating result toast (score / XP / stars) â”€â”€ */}
        {quizToast && (() => {
          const t = quizToast;
          if (t.type === 'stars') {
            return (
              <div className="quiz-score-toast quiz-toast-stars animate-fade-in" style={{
                position: 'fixed', bottom: '24px', right: '24px',
                background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                border: '1px solid rgba(245,158,11,0.4)',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.12)',
                borderRadius: '12px', padding: '16px 20px', zIndex: 1000,
                display: 'flex', alignItems: 'center', gap: '14px', animation: 'fadeIn 0.3s ease-out'
              }}>
                <div style={{ fontSize: '28px', lineHeight: 1 }}>â­</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#92400E', marginBottom: '5px' }}>
                    {t.count === 3 ? 'Perfect!' : t.count === 2 ? 'Great work!' : 'Chapter done!'}
                  </div>
                  <div className="quiz-toast-star-row">
                    {[1,2,3].map(n => (
                      <svg key={n} width="20" height="20" viewBox="0 0 24 24"
                        fill={n <= t.count ? '#F59E0B' : 'none'}
                        stroke={n <= t.count ? '#F59E0B' : '#D1D5DB'}
                        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          if (t.type === 'xp') {
            return (
              <div className="quiz-score-toast quiz-toast-xp animate-fade-in" style={{
                position: 'fixed', bottom: '24px', right: '24px',
                background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                border: '1px solid rgba(245,158,11,0.4)',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.12)',
                borderRadius: '12px', padding: '16px 20px', zIndex: 1000,
                display: 'flex', alignItems: 'center', gap: '14px', animation: 'fadeIn 0.3s ease-out'
              }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '50%',
                  background: 'rgba(245,158,11,0.2)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#F59E0B" stroke="none">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#92400E' }}>
                    +{t.earned} XP Earned!
                  </div>
                  <div style={{ fontSize: '11px', color: '#B45309', marginTop: '2px' }}>
                    {t.earned} of {t.max} max XP for this chapter
                  </div>
                </div>
              </div>
            );
          }
          // default: score toast
          return (
            <div className="quiz-score-toast animate-fade-in" style={{
              position: 'fixed', bottom: '24px', right: '24px',
              background: 'var(--white)',
              border: '1px solid var(--border)',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
              borderRadius: '8px', padding: '16px 20px', zIndex: 1000,
              display: 'flex', alignItems: 'center', gap: '12px', animation: 'fadeIn 0.3s ease-out'
            }}>
              <div style={{
                background: t.score >= 80 ? 'var(--accent-light)' : 'rgba(220,38,38,0.08)',
                color: t.score >= 80 ? 'var(--accent-text)' : 'var(--error)',
                width: '36px', height: '36px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 'bold', fontSize: '12px'
              }}>
                {t.score}%
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text)' }}>
                  {t.score >= 80 ? 'Quiz Passed!' : 'Quiz Score Reported'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Scored {t.points}/{t.max} points on chapter exercise.
                </div>
              </div>
            </div>
          );
        })()}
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
              Get instant lifetime access to all locked modules, chapters, and sub-chapters in <strong>{course.title}</strong> and all other Strata courses.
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

      {/* Reset Progress Modal */}
      {showResetModal && (
        <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reset Course Progress</h3>
              <button className="modal-close-btn" onClick={() => setShowResetModal(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <p className="modal-desc" style={{ color: 'var(--error)', fontWeight: 500 }}>
              âš ï¸ If you click this, you will lose all your progress.
            </p>
            <p className="modal-desc">
              This action cannot be undone. All completed chapters and bookmarks will be reset.
            </p>
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <Button variant="outline" fullWidth size="lg" onClick={() => setShowResetModal(false)}>
                Cancel
              </Button>
              <Button variant="danger" fullWidth size="lg" onClick={handleResetCourse}>
                Reset Progress
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Creator Guide & AI Prompt Modal */}
      {showGuideModal && (
        <div className="modal-overlay" onClick={() => setShowGuideModal(false)}>
          <div 
            className="modal" 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              maxWidth: '780px', 
              width: '95%', 
              maxHeight: '90vh', 
              overflowY: 'auto', 
              borderRadius: '12px',
              padding: '24px'
            }}
          >
            <div className="modal-header" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-16.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-16.25v14.25" />
                </svg>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Strata Interactive Module Design & Integration Guide</h3>
              </div>
              <button 
                className="modal-close-btn" 
                onClick={() => setShowGuideModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div className="guide-modal-content" style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '13px', lineHeight: '1.5', color: 'var(--text)' }}>
              
              {/* Part 0: Recommended Guide File Download */}
              <section style={{ background: 'rgba(29, 78, 216, 0.03)', padding: '16px', border: '1px solid var(--border-strong)', borderLeft: '4px solid var(--accent)', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13.5px', color: 'var(--accent-text)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  ðŸ“¥ Recommended: Upload HTML Design Guide to AI Agents
                </h4>
                <p style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  Instead of copying plain text prompts, you can attach/upload the <strong>Strata HTML Design Guide</strong> directly as a reference file to your AI agent. It contains precise color variables, consolidated layout screenshots, living button examples, interactive options states, and copy-pasteable templates for quizzes, simulations, and coding sandboxes.
                </p>
                <a 
                  href="/strata-design-guide.html" 
                  download="strata-design-guide.html"
                  className="btn btn-primary btn-sm"
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  Download strata-design-guide.html
                </a>
              </section>

              {/* Part 1: Design Principles */}
              <section>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>ðŸŽ¨ 1. Visual & Interactive Design Principles</h4>
                <div style={{ background: 'rgba(20, 18, 16, 0.02)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <li><strong>Typography:</strong> Always use <code>'Outfit'</code> for headers and <code>'Inter'</code> for body text (pulled from Google Fonts). Avoid default system serif fonts.</li>
                    <li><strong>Color System:</strong> Restrict colors to light-neutral surfaces (whites, slate greys <code>#F8FAFC</code>), deep text (<code>#0F172A</code>), and clean indigo (<code>#4F46E5</code>) or violet accents. Use harmonious green (<code>#10B981</code>) or orange triggers for feedback.</li>
                    <li><strong>Premium UI Aesthetics:</strong> Incorporate subtle glassmorphism (soft blurs, shadows, thin border lines), smooth transition curves (<code>0.2s ease-out</code>), and rounded button styles.</li>
                    <li><strong>Micro-interactions:</strong> Standardize scale down triggers on active clicks, clean pulsing dots for pending tasks, and gentle translation slide-ins on loading.</li>
                  </ul>
                </div>
              </section>

              {/* Part 2: Communication Protocol */}
              <section>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>ðŸ”Œ 2. Iframe Parent Communication Protocol</h4>
                <p style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>
                  The Strata host automatically injects the <code>window.Strata</code> API runtime script. Your custom Javascript code can call these API methods to exchange telemetry:
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{ background: 'rgba(20, 18, 16, 0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--text)' }}>Strata.complete()</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Marks the active chapter complete on Strata, triggering state unlock and progress badges.</div>
                  </div>
                  <div style={{ background: 'rgba(20, 18, 16, 0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--text)' }}>Strata.score(points, max)</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Reports activity grade to Strata. Displays a success notification toast on the top screen.</div>
                  </div>
                  <div style={{ background: 'rgba(20, 18, 16, 0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--text)' }}>Strata.log(msg, type)</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Sends diagnostic traces to the developer monitor panel. Types: 'info', 'success', 'warning', 'error'.</div>
                  </div>
                  <div style={{ background: 'rgba(20, 18, 16, 0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--text)' }}>Strata.onMessage(cb)</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Registers a listener for host triggers (like 'hint' to show hints, or 'reset' to clear status).</div>
                  </div>
                </div>
              </section>

              {/* Part 3: Copyable AI Agent Prompt */}
              <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>ðŸ¤– 3. Copyable AI Agent Prompt</h4>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(aiAgentPromptText);
                      setPromptCopied(true);
                      setTimeout(() => setPromptCopied(false), 2000);
                    }}
                    style={{
                      background: 'var(--accent-light)',
                      color: 'var(--accent-text)',
                      border: 'none',
                      padding: '6px 12px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'all 0.15s'
                    }}
                  >
                    {promptCopied ? 'âœ“ Copied!' : 'ðŸ“‹ Copy Prompt'}
                  </button>
                </div>
                <textarea 
                  readOnly 
                  value={aiAgentPromptText} 
                  style={{
                    width: '100%',
                    height: '180px',
                    fontFamily: 'monospace',
                    fontSize: '11px',
                    padding: '12px',
                    background: 'var(--surface-raised)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '8px',
                    color: 'var(--text)',
                    resize: 'none',
                    outline: 'none'
                  }}
                />
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
