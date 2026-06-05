import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { compileSdsMarkdown, renderMathInElement } from '../utils/sdsParser';
import { supabase } from '../utils/supabase';

const isPromptUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const cleanUrl = url.trim();
  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://') || cleanUrl.startsWith('data:') || cleanUrl.startsWith('/') || cleanUrl.startsWith('./')) {
    return false;
  }
  // Check if it is a 4-digit alphanumeric code
  const is4DigitCode = /^[0-9A-Z]{4}$/i.test(cleanUrl);
  if (is4DigitCode) {
    return false;
  }
  return true;
};

const isAudioUrl = (urlVal) => {
  if (!urlVal || typeof urlVal !== 'string') return false;
  const clean = urlVal.toLowerCase().split('?')[0].split('#')[0].trim();
  return (
    clean.endsWith('.mp3') ||
    clean.endsWith('.wav') ||
    clean.endsWith('.m4a') ||
    clean.endsWith('.ogg') ||
    clean.endsWith('.aac') ||
    clean.endsWith('.flac') ||
    clean.endsWith('.mpga') ||
    clean.startsWith('data:audio/')
  );
};

/**
 * RichTextRenderer compiles SDS Markdown (highlights, colors, sizes, tooltips, underlines,
 * annotations, sub/sup, small caps, and KaTeX math nodes) and renders them natively.
 */
function RichTextRenderer({ text, className = '' }) {
  const containerRef = useRef(null);
  const compiledHtml = useMemo(() => compileSdsMarkdown(text), [text]);

  useEffect(() => {
    if (containerRef.current) {
      renderMathInElement(containerRef.current);
    }
  });

  return (
    <div 
      ref={containerRef} 
      className={`sds-rich-text ${className}`.trim()} 
      dangerouslySetInnerHTML={{ __html: compiledHtml }} 
    />
  );
}

/**
 * KeynoteBlock renders an interactive Q&A reveal card (flashcard-style) 
 * with micro-animations and custom theme accenting.
 */
function KeynoteBlock({ question, answer }) {
  const [revealed, setRevealed] = useState(false);
  const containerRef = useRef(null);
  const compiledAnswer = useMemo(() => compileSdsMarkdown(answer), [answer]);

  useEffect(() => {
    if (containerRef.current && revealed) {
      renderMathInElement(containerRef.current);
    }
  }, [revealed, compiledAnswer]);

  return (
    <div className={`sds-keynote-card ${revealed ? 'is-revealed' : ''}`}>
      <div 
        className="sds-keynote-header" 
        onClick={() => setRevealed(prev => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setRevealed(prev => !prev); }}
      >
        <div className="sds-keynote-header-left">
          <div className="sds-keynote-q-badge">Q</div>
          <div className="sds-keynote-question">{question}</div>
        </div>
        <button className="sds-keynote-reveal-btn" aria-label={revealed ? 'Hide Answer' : 'Reveal Answer'}>
          <span className="sds-keynote-btn-text">{revealed ? 'Hide' : 'Reveal'}</span>
          <svg className="sds-keynote-btn-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: revealed ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)' }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>
      
      {revealed && (
        <div ref={containerRef} className="sds-keynote-body animate-slide-down">
          <div className="sds-keynote-divider" />
          <div className="sds-keynote-content-row">
            <div className="sds-keynote-a-badge">A</div>
            <div className="sds-keynote-answer" dangerouslySetInnerHTML={{ __html: compiledAnswer }} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * AlertBlock â€” Dismissible alert strip with its own state
 */
function AlertBlock({ alertType, block, localStyle }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const fallback = {
    info: { color: '#3B82F6', icon: 'â„¹' },
    success: { color: '#10B981', icon: 'âœ“' },
    warning: { color: '#F59E0B', icon: 'âš ' },
    danger: { color: '#DC2626', icon: 'âœ•' },
    neutral: { color: '#71717A', icon: 'Â·' }
  };

  const type = (alertType || 'info').toLowerCase();
  const defaults = fallback[type] || fallback.info;

  const accentColor = block.color || defaults.color;
  const icon = block.icon || defaults.icon;

  const combinedStyle = {
    '--alert-accent': accentColor,
    ...localStyle
  };

  return (
    <div className="sds-alert-block" style={combinedStyle}>
      <span className="sds-alert-icon">{icon}</span>
      <div className="sds-alert-body">
        {block.title && <span className="sds-alert-title">{block.title}</span>}
        {block.text && <span className="sds-alert-text">{block.text}</span>}
      </div>
      {block.dismissible !== false && (
        <button
          className="sds-alert-dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
        >
          ✖
        </button>
      )}
    </div>
  );
}

/**
 * SdsGraphBlock — A premium, native canvas-based interactive graph plane.
 * Supports: pan, zoom, equation plotting, preset curves.
 */
function SdsGraphBlock({ block }) {
  const title = block.title || 'Interactive Graph';
  const subtitle = block.subtitle || 'Equation Plotter';
  const initialEquations = Array.isArray(block.equations) ? block.equations : [];

  // ── View State ──
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [zoom, setZoom] = useState(50); // pixels per unit

  // Keep display settings as constants to ensure grid is always drawn beautifully
  const showSubgrid = true;
  const showLabels = true;
  const showAxes = true;

  // ── Equation State ──
  const EQ_COLORS = ['#1D4ED8', '#DC2626', '#16A34A', '#D97706', '#7C3AED', '#0891B2'];
  const [equations, setEquations] = useState(() =>
    initialEquations.length > 0
      ? initialEquations.map((expr, i) => ({ id: i, expr, color: EQ_COLORS[i % EQ_COLORS.length] }))
      : [{ id: 0, expr: 'sin(x)', color: EQ_COLORS[0] }]
  );

  // ── Coordinate Lines State ──
  const LINE_COLORS = ['#DC2626', '#1D4ED8', '#16A34A', '#D97706', '#7C3AED', '#141210'];
  const [lines, setLines] = useState(() =>
    (Array.isArray(block.lines) ? block.lines : []).map((line, idx) => ({
      id: line.id ?? `${Date.now()}_${idx}_${Math.random()}`,
      points: Array.isArray(line.points) ? line.points : [],
      rawInput: Array.isArray(line.points) ? line.points.map(([x, y]) => `${x},${y}`).join('; ') : '',
      style: line.style || 'solid', // 'solid' | 'dashed' | 'dotted'
      color: line.color || LINE_COLORS[idx % LINE_COLORS.length],
      width: line.width || 2.2
    }))
  );

  // ── Panning State ──
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef(null);
  const panBaseRef = useRef({ x: 0, y: 0 });

  // ── HUD State ──
  const [hoverCoords, setHoverCoords] = useState(null);

  // ── Canvas Ref ──
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // ── Coordinate Helpers ──
  const screenToGraph = useCallback((sx, sy, canvas, pX, pY, z) => {
    const cw = canvas.width / (window.devicePixelRatio || 1);
    const ch = canvas.height / (window.devicePixelRatio || 1);
    const ox = cw / 2 + pX;
    const oy = ch / 2 + pY;
    return { x: (sx - ox) / z, y: -(sy - oy) / z };
  }, []);

  const graphToScreen = useCallback((gx, gy, canvas, pX, pY, z) => {
    const cw = canvas.width / (window.devicePixelRatio || 1);
    const ch = canvas.height / (window.devicePixelRatio || 1);
    const ox = cw / 2 + pX;
    const oy = ch / 2 + pY;
    return { sx: ox + gx * z, sy: oy - gy * z };
  }, []);

  // ── Math Parser ──
  const evalExpr = useCallback((expr, x) => {
    try {
      let clean = expr.trim();
      clean = clean.replace(/^(?:y|f\(x\))\s*=\s*/i, '');
      clean = clean.replace(/\^/g, '**');

      // eslint-disable-next-line no-new-func
      const fn = new Function('x', 'PI', 'E', `with(Math) { return (${clean}); }`);
      const y = fn(x, Math.PI, Math.E);
      return (typeof y === 'number' && isFinite(y)) ? y : null;
    } catch {
      return null;
    }
  }, []);

  // ── Canvas Rendering ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = containerRef.current;
    if (!container) return;
    const dpr = window.devicePixelRatio || 1;

    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cw = rect.width;
    const ch = rect.height;
    const ox = cw / 2 + panX;
    const oy = ch / 2 + panY;

    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, cw, ch);

    // ── Subgrid ──
    if (showSubgrid && zoom >= 20) {
      const subStep = zoom / 5;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(180,180,200,0.25)';
      ctx.lineWidth = 0.5;
      const startXs = Math.floor(-ox / subStep);
      const endXs = Math.ceil((cw - ox) / subStep);
      const startYs = Math.floor(-oy / subStep);
      const endYs = Math.ceil((ch - oy) / subStep);
      for (let i = startXs; i <= endXs; i++) {
        const sx = ox + i * subStep;
        ctx.moveTo(sx, 0); ctx.lineTo(sx, ch);
      }
      for (let j = startYs; j <= endYs; j++) {
        const sy = oy + j * subStep;
        ctx.moveTo(0, sy); ctx.lineTo(cw, sy);
      }
      ctx.stroke();
    }

    // ── Main Grid ──
    const startX = Math.floor(-ox / zoom);
    const endX = Math.ceil((cw - ox) / zoom);
    const startY = Math.floor(-oy / zoom);
    const endY = Math.ceil((ch - oy) / zoom);

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(150,150,170,0.35)';
    ctx.lineWidth = 1;
    for (let i = startX; i <= endX; i++) {
      const sx = ox + i * zoom;
      ctx.moveTo(sx, 0); ctx.lineTo(sx, ch);
    }
    for (let j = startY; j <= endY; j++) {
      const sy = oy + j * zoom;
      ctx.moveTo(0, sy); ctx.lineTo(cw, sy);
    }
    ctx.stroke();

    // ── Axes ──
    if (showAxes) {
      ctx.strokeStyle = 'rgba(20,18,16,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, oy); ctx.lineTo(cw, oy); // X-axis
      ctx.moveTo(ox, 0); ctx.lineTo(ox, ch); // Y-axis
      ctx.stroke();

      // Axis arrowheads
      const aw = 7;
      ctx.fillStyle = 'rgba(20,18,16,0.5)';
      ctx.beginPath();
      ctx.moveTo(cw, oy); ctx.lineTo(cw - aw, oy - aw / 2); ctx.lineTo(cw - aw, oy + aw / 2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox, 0); ctx.lineTo(ox - aw / 2, aw); ctx.lineTo(ox + aw / 2, aw);
      ctx.closePath(); ctx.fill();

      // Labels
      if (showLabels && zoom >= 30) {
        ctx.font = '11px "Fira Code", monospace';
        ctx.fillStyle = 'rgba(100,95,90,0.7)';
        ctx.textAlign = 'center';
        for (let i = startX; i <= endX; i++) {
          if (i === 0) continue;
          const sx = ox + i * zoom;
          ctx.fillText(String(i), sx, oy + 14);
        }
        ctx.textAlign = 'right';
        for (let j = startY; j <= endY; j++) {
          if (j === 0) continue;
          const sy = oy + j * zoom;
          ctx.fillText(String(-j), ox - 5, sy + 4);
        }
      }
    }

    // ── Plot Equations ──
    equations.forEach(({ expr, color }) => {
      if (!expr.trim()) return;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      let penDown = false;
      const steps = Math.ceil(cw * 1.5);
      for (let px = 0; px <= steps; px++) {
        const sx = (px / steps) * cw;
        const gx = (sx - ox) / zoom;
        const gy = evalExpr(expr, gx);
        if (gy === null) { penDown = false; continue; }
        const sy = oy - gy * zoom;
        if (!penDown) { ctx.moveTo(sx, sy); penDown = true; }
        else { ctx.lineTo(sx, sy); }
      }
      ctx.stroke();
    });

    // ── Plot Coordinate Lines ──
    lines.forEach(({ points, style, color, width }) => {
      if (!points || points.length === 0) return;

      ctx.beginPath();
      ctx.strokeStyle = color || '#DC2626';
      ctx.lineWidth = width || 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (style === 'dashed') {
        ctx.setLineDash([6, 6]);
      } else if (style === 'dotted') {
        ctx.setLineDash([2, 4]);
      } else {
        ctx.setLineDash([]);
      }

      let first = true;
      points.forEach(([gx, gy]) => {
        const { sx, sy } = graphToScreen(gx, gy, canvas, panX, panY, zoom);
        if (first) {
          ctx.moveTo(sx, sy);
          first = false;
        } else {
          ctx.lineTo(sx, sy);
        }
      });
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = color || '#DC2626';
      points.forEach(([gx, gy]) => {
        const { sx, sy } = graphToScreen(gx, gy, canvas, panX, panY, zoom);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fafafa';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });

    ctx.setLineDash([]);

  }, [panX, panY, zoom, equations, lines, evalExpr, graphToScreen]);

  // ── Pointer Events ──
  const getCanvasPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const pos = getCanvasPos(e);
    setIsPanning(true);
    panStartRef.current = pos;
    panBaseRef.current = { x: panX, y: panY };
  };

  const handlePointerMove = (e) => {
    e.preventDefault();
    const pos = getCanvasPos(e);

    if (canvasRef.current) {
      const g = screenToGraph(pos.x, pos.y, canvasRef.current, panX, panY, zoom);
      setHoverCoords({ x: g.x.toFixed(2), y: g.y.toFixed(2) });
    }

    if (isPanning && panStartRef.current) {
      const dx = pos.x - panStartRef.current.x;
      const dy = pos.y - panStartRef.current.y;
      setPanX(panBaseRef.current.x + dx);
      setPanY(panBaseRef.current.y + dy);
    }
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.12 : 0.88;
    setZoom(prev => Math.max(10, Math.min(300, prev * delta)));
  };

  // ── Equation Management ──
  const addEquation = () => {
    const id = Date.now();
    setEquations(prev => [...prev, { id, expr: '', color: EQ_COLORS[prev.length % EQ_COLORS.length] }]);
  };
  const removeEquation = (id) => setEquations(prev => prev.filter(e => e.id !== id));
  const updateEquation = (id, expr) => setEquations(prev => prev.map(e => e.id === id ? { ...e, expr } : e));

  // ── Coordinate Lines Helpers ──
  const parseCoordinates = (str) => {
    const matches = str.match(/-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?/g);
    if (!matches) return [];
    return matches.map(m => {
      const parts = m.split(',').map(Number);
      return [parts[0], parts[1]];
    });
  };

  const addLine = () => {
    const id = Date.now();
    const color = LINE_COLORS[lines.length % LINE_COLORS.length];
    setLines(prev => [...prev, { id, points: [], rawInput: '', style: 'solid', color, width: 2.2 }]);
  };

  const removeLine = (id) => setLines(prev => prev.filter(l => l.id !== id));

  const updateLinePoints = (id, rawVal) => {
    setLines(prev => prev.map(l => {
      if (l.id !== id) return l;
      return { ...l, rawInput: rawVal, points: parseCoordinates(rawVal) };
    }));
  };

  const updateLineStyle = (id, style) => {
    setLines(prev => prev.map(l => (l.id === id ? { ...l, style } : l)));
  };

  const updateLineColor = (id, color) => {
    setLines(prev => prev.map(l => (l.id === id ? { ...l, color } : l)));
  };

  const handleReset = () => { setPanX(0); setPanY(0); setZoom(50); };

  return (
    <div className="sds-graph-block-card">
      <div className="sds-graph-header">
        <div className="sds-graph-title-group">
          <span className="sds-graph-title">{title}</span>
          <span className="sds-graph-subtitle">{subtitle}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button className="sds-graph-hud-btn" title="Zoom In" onClick={() => setZoom(z => Math.min(300, z * 1.25))}>+</button>
          <button className="sds-graph-hud-btn" title="Zoom Out" onClick={() => setZoom(z => Math.max(10, z * 0.8))}>-</button>
          <button className="sds-graph-hud-btn" title="Reset View" onClick={handleReset} style={{ fontSize: 11 }}>Reset</button>
        </div>
      </div>

      <div className="sds-graph-layout">
        <div className="sds-graph-main">
          <div
            className="sds-graph-canvas-container"
            ref={containerRef}
            style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={() => { handlePointerUp(); setHoverCoords(null); }}
            onWheel={handleWheel}
            onContextMenu={e => e.preventDefault()}
          >
            <canvas ref={canvasRef} className="sds-graph-canvas" />
            <div className={`sds-graph-hud-coords ${hoverCoords ? 'is-active' : ''}`}>
              <span className="coord-label">x =</span>
              <span className="coord-val">{hoverCoords?.x ?? '—'}</span>
              <span className="coord-label" style={{ marginLeft: 6 }}>y =</span>
              <span className="coord-val">{hoverCoords?.y ?? '—'}</span>
            </div>
          </div>
        </div>

        <div className="sds-graph-sidebar">
          <div className="sds-graph-panel-content">
            <div>
              <div className="sds-graph-section-title">Equations</div>
              {equations.map(eq => (
                <div key={eq.id} className="sds-graph-equation-item">
                  <div className="sds-graph-eq-color-dot" style={{ background: eq.color }} />
                  <input
                    className="sds-graph-eq-input"
                    value={eq.expr}
                    onChange={e => updateEquation(eq.id, e.target.value)}
                    placeholder="e.g. sin(x)"
                    spellCheck={false}
                  />
                  <button className="sds-graph-eq-remove" onClick={() => removeEquation(eq.id)}>×</button>
                </div>
              ))}
              <button className="sds-graph-add-eq-btn" onClick={addEquation} style={{ marginTop: 8 }}>
                + Add Equation
              </button>
            </div>

            {/* Coordinate Lines */}
            <div style={{ marginTop: 20 }}>
              <div className="sds-graph-section-title">Coordinate Lines</div>
              {lines.map(line => (
                <div key={line.id} className="sds-graph-line-item" style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <div className="sds-graph-eq-color-dot" style={{ background: line.color }} />
                    <input
                      className="sds-graph-eq-input"
                      value={line.rawInput}
                      onChange={e => updateLinePoints(line.id, e.target.value)}
                      placeholder="e.g. 3,5; 5,6; 0,6"
                      spellCheck={false}
                      style={{ flex: 1 }}
                    />
                    <button className="sds-graph-eq-remove" onClick={() => removeLine(line.id)}>×</button>
                  </div>
                  
                  {/* Style and Color Selectors */}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, paddingLeft: 16 }}>
                    <select
                      className="sds-graph-style-select"
                      value={line.style}
                      onChange={e => updateLineStyle(line.id, e.target.value)}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e0e0e0',
                        borderRadius: '4px',
                        fontSize: '11px',
                        padding: '2px 4px',
                        color: 'var(--text-main, #141210)',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                      <option value="dotted">Dotted</option>
                    </select>

                    <div style={{ display: 'flex', gap: 4 }}>
                      {LINE_COLORS.map(c => (
                        <button
                          key={c}
                          className="sds-graph-line-color-dot"
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: c,
                            border: line.color === c ? '1.5px solid #141210' : '1px solid rgba(0,0,0,0.1)',
                            cursor: 'pointer',
                            padding: 0
                          }}
                          onClick={() => updateLineColor(line.id, c)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <button className="sds-graph-add-eq-btn" onClick={addLine} style={{ marginTop: 8 }}>
                + Add Line
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * SandboxBlock renders a sandboxed iframe with direct HTML or a referenced URL,
 * adjusting its height dynamically based on content but strictly bounded to prevent infinite growth.
 */
function SandboxBlock({ html, url, title, height }) {
  const iframeRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(height || 350);
  const [fetchedHtml, setFetchedHtml] = useState(null);
  const [fetchFailed, setFetchFailed] = useState(false);

  const isPrompt = isPromptUrl(url) || (typeof url === 'string' && /^[0-9A-Z]{4}$/i.test(url.trim()));

  // 1. Listen for height postMessages from the sandboxed frame
  useEffect(() => {
    const handler = (e) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (e.data && e.data.type === 'iframeHeight' && typeof e.data.height === 'number') {
        // Cap maximum height at 600px for proper document flow (do not enforce a minimum height)
        const clampedHeight = Math.min(e.data.height + 16, 600);
        setIframeHeight(clampedHeight);
      }
    };
    window.addEventListener('message', handler);
    return () => {
      window.removeEventListener('message', handler);
    };
  }, []);

  // 2. Fetch external HTML files if a URL is provided (prevents X-Frame-Options/CORS block blocks)
  useEffect(() => {
    if (!url || isPrompt) {
      setFetchedHtml(null);
      setFetchFailed(false);
      return;
    }

    let active = true;
    async function getHtml() {
      try {
        // Rewrite Catbox URLs to use local Vite dev-server proxy to bypass CORS 100% reliably
        let fetchUrl = url;
        if (url.startsWith('https://files.catbox.moe/')) {
          fetchUrl = url.replace('https://files.catbox.moe/', '/api-files-catbox/');
        }

        // Try direct fetch first (or local same-origin proxy)
        let res = await fetch(fetchUrl);
        if (!res.ok) {
          console.warn('[SandboxBlock] Direct fetch failed or CORS blocked. Trying via corsproxy.io...');
          res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
        }
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const text = await res.text();
        if (active) {
          setFetchedHtml(text);
          setFetchFailed(false);
        }
      } catch (err) {
        // If direct/proxy fetch throws (CORS/Network error), immediately attempt corsproxy.io fallback
        console.warn('[SandboxBlock] Direct fetch threw error. Trying fallback via corsproxy.io...', err);
        try {
          const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
          if (!res.ok) throw new Error(`Proxy HTTP error: ${res.status}`);
          const text = await res.text();
          if (active) {
            setFetchedHtml(text);
            setFetchFailed(false);
            return;
          }
        } catch (proxyErr) {
          console.error('[SandboxBlock] Both direct fetch and CORS proxy fallback failed:', proxyErr);
        }
        
        if (active) {
          setFetchFailed(true);
        }
      }
    }
    getHtml();
    return () => {
      active = false;
    };
  }, [url, isPrompt]);

  const wrappedHtml = useMemo(() => {
    const rawHtml = html || fetchedHtml;
    if (!rawHtml) return '';
    const parentOrigin = window.location.origin;
    const inject = `
<script>
  (function() {
    function initHeightAdjustment() {
      var lastHeight = 0;
      function sendHeight() {
        var newHeight = document.body ? Math.ceil(document.body.getBoundingClientRect().height) : document.documentElement.scrollHeight;
        if (newHeight !== lastHeight) {
          lastHeight = newHeight;
          window.parent.postMessage({ type: 'iframeHeight', height: newHeight }, '${parentOrigin}');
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
    padding: 12px;
    font-family: 'Outfit', 'Inter', system-ui, -apple-system, sans-serif;
    font-size: 14.5px;
    line-height: 1.6;
    color: #44403C;
    background: transparent;
    overflow-x: hidden;
  }
</style>`;

    if (rawHtml.includes('</head>')) {
      return rawHtml.replace('</head>', inject + '</head>');
    }
    return inject + rawHtml;
  }, [html, fetchedHtml]);

  if (isPrompt) {
    return (
      <div className="sds-prompt-placeholder is-sandbox">
        <span className="sds-prompt-icon">ðŸ”Œ</span>
        <div className="sds-prompt-details">
          <div className="sds-prompt-title">Pending Interactive Sandbox Upload</div>
          <div className="sds-prompt-desc">"{url}"</div>
        </div>
      </div>
    );
  }

  // Determine rendering attributes:
  // If we directly have embedded html, OR we fetched successfully -> use srcDoc
  // If fetch failed OR we only have url but no html -> use src as fallback
  const useSrcDoc = !!html || (!!fetchedHtml && !fetchFailed);
  const src = !useSrcDoc ? url : undefined;
  const srcDoc = useSrcDoc ? wrappedHtml : undefined;

  return (
    <div className="sds-sandbox-container">
      {title && <div className="sds-sandbox-title">{title}</div>}
      <div className="sds-sandbox-wrapper">
        <iframe
          ref={iframeRef}
          src={src}
          srcDoc={srcDoc}
          title={title || 'Interactive Sandbox'}
          sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
          style={{
            width: '100%',
            height: iframeHeight,
            border: 'none',
            display: 'block',
            background: 'transparent',
            transition: 'height 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'auto'
          }}
        />
      </div>
    </div>
  );
}


/**
 * SdsChart renders a beautiful pure SVG-based dynamic responsive chart.
 * Supports: Bar, Line, Pie, Area, Radar, Gantt, Scatter.
 */
function SdsChart({ chartId = 'sds-chart', chartType = 'bar', data = [], title = '', color = 'var(--sds-accent)' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const chartHeight = 230;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 50;
  
  const chartWidth = 500;
  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = chartHeight - paddingTop - paddingBottom;

  const items = useMemo(() => {
    return data.map((item, idx) => {
      const val = typeof item === 'object' ? item.value : Number(item);
      const lbl = typeof item === 'object' ? item.label : `Item ${idx + 1}`;
      const col = typeof item === 'object' ? item.color || color : color;
      return { value: val, label: lbl, color: col };
    });
  }, [data, color]);

  const maxVal = useMemo(() => {
    const values = items.map(d => d.value);
    return Math.max(...values, 10);
  }, [items]);

  const renderBarChart = () => {
    const barSpacing = innerWidth / items.length;
    const barWidth = Math.min(36, Math.max(10, barSpacing * 0.6));
    const gridLevels = [0.25, 0.5, 0.75, 1.0];
    
    return (
      <g>
        {/* Background Grid Lines */}
        {gridLevels.map((lvl, gIdx) => {
          const y = paddingTop + innerHeight * (1 - lvl);
          const gridVal = Math.round(maxVal * lvl);
          return (
            <g key={`grid-${gIdx}`}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={paddingLeft + innerWidth} 
                y2={y} 
                className="sds-chart-grid-line" 
              />
              <text 
                x={paddingLeft - 8} 
                y={y + 3} 
                textAnchor="end" 
                className="sds-chart-axis-text" 
                style={{ fontSize: '9px', fill: 'var(--text-muted)' }}
              >
                {gridVal}
              </text>
            </g>
          );
        })}
        
        {/* Bars */}
        {items.map((d, idx) => {
          const pct = d.value / maxVal;
          const barHeight = innerHeight * pct;
          const x = paddingLeft + (idx * barSpacing) + (barSpacing - barWidth) / 2;
          const y = paddingTop + innerHeight - barHeight;
          const isHovered = hoveredIdx === idx;
          
          return (
            <g 
              key={idx} 
              className="sds-chart-bar-group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect 
                x={x} 
                y={y} 
                width={barWidth} 
                height={barHeight} 
                rx={2} 
                fill={`url(#${chartId}-grad-${idx})`}
                className="sds-chart-bar"
                style={{
                  opacity: hoveredIdx === null || isHovered ? 1 : 0.65,
                  transition: 'opacity 0.2s ease, fill 0.2s ease'
                }}
              />
              <text 
                x={x + barWidth / 2} 
                y={y - 6} 
                textAnchor="middle" 
                className="sds-chart-value-text"
                style={{ 
                  fontSize: '10px', 
                  fontWeight: '700', 
                  fill: 'var(--text)',
                  opacity: hoveredIdx === null || isHovered ? 1 : 0.3,
                  transition: 'opacity 0.2s ease'
                }}
              >
                {d.value}
              </text>
              <text 
                x={x + barWidth / 2} 
                y={chartHeight - 15} 
                textAnchor="middle" 
                className="sds-chart-axis-text"
                style={{
                  fontWeight: isHovered ? 700 : 500,
                  fill: isHovered ? 'var(--text)' : 'var(--text-muted)',
                  transition: 'fill 0.2s ease'
                }}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  const renderLineChart = (isArea = false) => {
    if (items.length === 0) return null;
    const colSpacing = innerWidth / (items.length - 1 || 1);
    
    const points = items.map((d, idx) => {
      const x = paddingLeft + idx * colSpacing;
      const y = paddingTop + innerHeight - (innerHeight * (d.value / maxVal));
      return { x, y, ...d };
    });

    const getBezierPath = (pts) => {
      if (pts.length === 0) return '';
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
      
      let path = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cpX1 = p0.x + (p1.x - p0.x) / 2;
        const cpY1 = p0.y;
        const cpX2 = p0.x + (p1.x - p0.x) / 2;
        const cpY2 = p1.y;
        path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
      }
      return path;
    };

    const pathD = getBezierPath(points);
    const areaD = `${pathD} L ${points[points.length - 1].x} ${paddingTop + innerHeight} L ${points[0].x} ${paddingTop + innerHeight} Z`;

    return (
      <g>
        {isArea && (
          <path 
            d={areaD} 
            fill={`url(#${chartId}-area-grad)`} 
            className="sds-chart-area-path"
          />
        )}
        <path 
          d={pathD} 
          fill="none" 
          stroke={color} 
          strokeWidth={3} 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          className="sds-chart-line-path"
        />
        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g 
              key={idx} 
              className="sds-chart-point-group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <circle 
                cx={p.x} 
                cy={p.y} 
                r={isHovered ? 7 : 5} 
                fill="#FFFFFF" 
                stroke={p.color} 
                strokeWidth={isHovered ? 4 : 3} 
                className="sds-chart-point-circle"
                style={{ transition: 'r 0.15s ease, stroke-width 0.15s ease' }}
              />
              <text 
                x={p.x} 
                y={p.y - 10} 
                textAnchor="middle" 
                className="sds-chart-value-text"
                style={{ 
                  fontSize: '10px', 
                  fontWeight: '700', 
                  fill: 'var(--text)',
                  opacity: hoveredIdx === null || isHovered ? 1 : 0.3,
                  transition: 'opacity 0.15s ease'
                }}
              >
                {p.value}
              </text>
              <text 
                x={p.x} 
                y={chartHeight - 15} 
                textAnchor="middle" 
                className="sds-chart-axis-text"
                style={{
                  fontWeight: isHovered ? 700 : 500,
                  fill: isHovered ? 'var(--text)' : 'var(--text-muted)'
                }}
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  const renderPieChart = (cxVal, cyVal, rVal) => {
    const total = items.reduce((sum, d) => sum + d.value, 0) || 1;
    const r = rVal || 70;
    const cx = cxVal || chartWidth / 2;
    const cy = cyVal || chartHeight / 2;
    
    let cumulativeAngle = -90;

    return (
      <g>
        {items.map((d, idx) => {
          const angle = (d.value / total) * 360;
          const currentCumulative = cumulativeAngle;
          cumulativeAngle += angle;

          const midAngle = currentCumulative + angle / 2;
          const radMid = (midAngle * Math.PI) / 180;
          const pushDistance = hoveredIdx === idx ? 6 : 0;
          const tx = pushDistance * Math.cos(radMid);
          const ty = pushDistance * Math.sin(radMid);

          const transformStyle = {
            transform: `translate(${tx}px, ${ty}px)`,
            transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            cursor: 'pointer'
          };

          if (angle >= 359) {
            return (
              <circle 
                key={idx} 
                cx={cx} 
                cy={cy} 
                r={r} 
                fill={`url(#${chartId}-grad-${idx})`} 
                stroke="#FFFFFF" 
                strokeWidth={1.5} 
                className="sds-chart-pie-slice"
                style={transformStyle}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          }
          
          const radStart = (currentCumulative * Math.PI) / 180;
          const radEnd = ((currentCumulative + angle) * Math.PI) / 180;
          
          const x1 = cx + r * Math.cos(radStart);
          const y1 = cy + r * Math.sin(radStart);
          const x2 = cx + r * Math.cos(radEnd);
          const y2 = cy + r * Math.sin(radEnd);
          
          const largeArcFlag = angle > 180 ? 1 : 0;
          
          const pathData = [
            `M ${cx} ${cy}`,
            `L ${x1} ${y1}`,
            `A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
            'Z'
          ].join(' ');

          return (
            <path 
              key={idx}
              d={pathData} 
              fill={`url(#${chartId}-grad-${idx})`} 
              stroke="#FFFFFF" 
              strokeWidth={1.5}
              className="sds-chart-pie-slice"
              style={transformStyle}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          );
        })}
      </g>
    );
  };

  const renderRadarChart = () => {
    const cx = chartWidth / 2;
    const cy = chartHeight / 2 - 10;
    const r = 60;
    const numPoints = items.length;
    
    const rings = [0.33, 0.66, 1.0];
    const ringPolygons = rings.map(ringPct => {
      const ringR = r * ringPct;
      const pts = [];
      for (let i = 0; i < numPoints; i++) {
        const angle = (i * 2 * Math.PI) / numPoints - Math.PI / 2;
        pts.push(`${cx + ringR * Math.cos(angle)},${cy + ringR * Math.sin(angle)}`);
      }
      return pts.join(' ');
    });

    const valPoints = items.map((d, idx) => {
      const angle = (idx * 2 * Math.PI) / numPoints - Math.PI / 2;
      const valPct = d.value / maxVal;
      const valR = r * valPct;
      return {
        x: cx + valR * Math.cos(angle),
        y: cy + valR * Math.sin(angle),
        ...d
      };
    });
    
    const polyD = valPoints.map(p => `${p.x},${p.y}`).join(' ');

    return (
      <g>
        {ringPolygons.map((pts, idx) => (
          <polygon 
            key={idx} 
            points={pts} 
            fill="none" 
            stroke="#E5E7EB" 
            strokeWidth={1} 
          />
        ))}
        
        {items.map((d, idx) => {
          const angle = (idx * 2 * Math.PI) / numPoints - Math.PI / 2;
          const lx = cx + (r * 1.25) * Math.cos(angle);
          const ly = cy + (r * 1.25) * Math.sin(angle);
          const isHovered = hoveredIdx === idx;
          return (
            <g key={idx}>
              <line 
                x1={cx} 
                y1={cy} 
                x2={cx + r * Math.cos(angle)} 
                y2={cy + r * Math.sin(angle)} 
                stroke="#E5E7EB" 
                strokeWidth={1}
              />
              <text 
                x={lx} 
                y={ly} 
                textAnchor="middle" 
                alignmentBaseline="middle" 
                className="sds-chart-axis-text"
                style={{
                  fontWeight: isHovered ? 700 : 500,
                  fill: isHovered ? 'var(--text)' : 'var(--text-muted)'
                }}
              >
                {d.label}
              </text>
            </g>
          );
        })}

        <polygon 
          points={polyD} 
          fill={`url(#${chartId}-radar-grad)`} 
          fillOpacity={0.4} 
          stroke={color} 
          strokeWidth={2}
          className="sds-chart-radar-poly"
        />

        {valPoints.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <circle 
              key={idx} 
              cx={p.x} 
              cy={p.y} 
              r={isHovered ? 6 : 4} 
              fill={p.color} 
              stroke="#FFFFFF" 
              strokeWidth={1.5} 
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
            />
          );
        })}
      </g>
    );
  };

  const renderGanttChart = () => {
    const labelWidth = 140; 
    const trackLeft = paddingLeft + labelWidth;
    const trackWidth = innerWidth - labelWidth;
    const rowHeight = innerHeight / items.length;

    return items.map((d, idx) => {
      const val = Math.min(100, Math.max(0, d.value));
      const barW = trackWidth * (val / 100);
      const startPct = idx * 0.12; 
      const startX = trackLeft + trackWidth * startPct;
      const finalW = Math.min(barW, trackWidth * (1 - startPct));
      const y = paddingTop + (idx * rowHeight) + (rowHeight - 16) / 2;
      const isHovered = hoveredIdx === idx;
      
      return (
        <g 
          key={idx} 
          className="sds-chart-gantt-group"
          onMouseEnter={() => setHoveredIdx(idx)}
          onMouseLeave={() => setHoveredIdx(null)}
          style={{ 
            cursor: 'pointer',
            opacity: hoveredIdx === null || isHovered ? 1 : 0.5,
            transition: 'opacity 0.2s ease'
          }}
        >
          <text 
            x={trackLeft - 10} 
            y={y + 11} 
            textAnchor="end"
            className="sds-chart-gantt-label"
            style={{ 
              fontSize: '10px', 
              fill: isHovered ? 'var(--sds-accent, var(--text))' : 'var(--text)', 
              fontWeight: isHovered ? 700 : 600,
              transition: 'fill 0.2s ease'
            }}
          >
            {d.label} ({val}%)
          </text>
          <rect 
            x={trackLeft} 
            y={y} 
            width={trackWidth} 
            height={16} 
            rx={1} 
            fill="var(--surface-raised, #F5F4F0)" 
            stroke="var(--border, #D9D5CE)"
            strokeWidth={0.5}
          />
          <rect 
            x={startX} 
            y={y} 
            width={finalW} 
            height={16} 
            rx={1} 
            fill={`url(#${chartId}-grad-${idx})`}
            className="sds-chart-bar"
          />
        </g>
      );
    });
  };

  const renderScatterChart = () => {
    return items.map((d, idx) => {
      const pctX = (idx + 1) / (items.length + 1);
      const pctY = d.value / maxVal;
      const x = paddingLeft + innerWidth * pctX;
      const y = paddingTop + innerHeight - (innerHeight * pctY);
      const isHovered = hoveredIdx === idx;
      
      return (
        <g 
          key={idx} 
          className="sds-chart-scatter-group"
          onMouseEnter={() => setHoveredIdx(idx)}
          onMouseLeave={() => setHoveredIdx(null)}
          style={{ cursor: 'pointer' }}
        >
          <circle 
            cx={x} 
            cy={y} 
            r={isHovered ? 8 : 6} 
            fill={`url(#${chartId}-grad-${idx})`}
            stroke="#FFFFFF" 
            strokeWidth={1.5}
            className="sds-chart-point"
            style={{ transition: 'r 0.15s ease' }}
          />
          <text 
            x={x} 
            y={y - 10} 
            textAnchor="middle" 
            className="sds-chart-value-text"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              fill: 'var(--text)',
              opacity: hoveredIdx === null || isHovered ? 1 : 0.3,
              transition: 'opacity 0.15s ease'
            }}
          >
            {d.value}
          </text>
          <text 
            x={x} 
            y={chartHeight - 15} 
            textAnchor="middle" 
            className="sds-chart-axis-text"
            style={{
              fontWeight: isHovered ? 700 : 500,
              fill: isHovered ? 'var(--text)' : 'var(--text-muted)'
            }}
          >
            {d.label}
          </text>
        </g>
      );
    });
  };

  if (chartType === 'pie') {
    const totalPie = items.reduce((sum, d) => sum + d.value, 0);
    const isPercentage = totalPie === 100;
    
    return (
      <div className="sds-chart-card">
        {title && <div className="sds-chart-title">{title}</div>}
        <div className="sds-chart-split-container">
          <div className="sds-chart-split-chart" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <svg viewBox="0 0 160 160" width="100%" height={160} style={{ maxWidth: '160px', display: 'block', overflow: 'visible' }}>
              <defs>
                {items.map((d, idx) => (
                  <linearGradient key={idx} id={`${chartId}-grad-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={d.color} stopOpacity={1} />
                    <stop offset="100%" stopColor={d.color} stopOpacity={0.75} />
                  </linearGradient>
                ))}
              </defs>
              {renderPieChart(80, 80, 75)}
              {/* Donut cutout */}
              <circle 
                cx={80} 
                cy={80} 
                r={75 * 0.55} 
                fill="var(--surface, #FAFAF7)" 
                stroke="var(--border, #D9D5CE)"
                strokeWidth={0.5}
              />
              <text
                x={80}
                y={84}
                textAnchor="middle"
                style={{ 
                  fontSize: '11px', 
                  fontWeight: 800, 
                  fill: 'var(--text)', 
                  fontFamily: 'var(--font-ui, sans-serif)',
                  pointerEvents: 'none'
                }}
              >
                {isPercentage ? `${totalPie}%` : totalPie}
              </text>
            </svg>
          </div>
          <div className="sds-chart-split-legend">
            {items.map((d, idx) => {
              const pct = Math.round((d.value / totalPie) * 100);
              const isHovered = hoveredIdx === idx;
              return (
                <div 
                  key={idx} 
                  className={`sds-legend-item ${isHovered ? 'is-hovered' : ''}`}
                  style={{
                    opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                    transition: 'opacity 0.2s ease, transform 0.2s ease',
                    transform: isHovered ? 'translateX(4px)' : 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <span className="sds-legend-color-dot" style={{ backgroundColor: d.color, transform: isHovered ? 'scale(1.2)' : 'none', transition: 'transform 0.2s ease' }} />
                  <span className="sds-legend-label" title={d.label} style={{ fontWeight: isHovered ? 700 : 600 }}>{d.label}</span>
                  <span className="sds-legend-pct" style={{ color: isHovered ? 'var(--text)' : 'var(--text-muted)' }}>{pct}% ({d.value})</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sds-chart-card">
      {title && <div className="sds-chart-title">{title}</div>}
      <div className="sds-chart-svg-wrapper">
        <svg 
          viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
          className="sds-chart-svg"
          width="100%"
          height="100%"
        >
          <defs>
            {/* Dynamic gradients for each color in dataset */}
            {items.map((d, idx) => (
              <linearGradient key={idx} id={`${chartId}-grad-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={d.color} stopOpacity={1} />
                <stop offset="100%" stopColor={d.color} stopOpacity={0.75} />
              </linearGradient>
            ))}
            {/* Line Area Gradient */}
            <linearGradient id={`${chartId}-area-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
            {/* Radar Area Gradient */}
            <linearGradient id={`${chartId}-radar-grad`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity={0.5} />
              <stop offset="100%" stopColor={color} stopOpacity={0.15} />
            </linearGradient>
          </defs>
          {chartType === 'bar' && renderBarChart()}
          {chartType === 'line' && renderLineChart(false)}
          {chartType === 'area' && renderLineChart(true)}
          {chartType === 'radar' && renderRadarChart()}
          {chartType === 'gantt' && renderGanttChart()}
          {chartType === 'scatter' && renderScatterChart()}
        </svg>
      </div>
    </div>
  );
}

/**
 * SdsAudioPlayer renders an interactive custom styled glassmorphism audio wave deck.
 */
function SdsAudioPlayer({ title = 'Audio Recording', description = 'Lesson explanation track', url = '' }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(err => {
          console.warn("Audio playback failed or was interrupted:", err);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
  }, [url]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const dur = audioRef.current.duration || 0;
      setCurrentTime(current);
      if (dur > 0) {
        setProgress((current / dur) * 100);
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  const formatTime = (secs) => {
    if (isNaN(secs) || !isFinite(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleTrackClick = (e) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const newTime = pct * duration;
    audioRef.current.currentTime = newTime;
    setProgress(pct * 100);
    setCurrentTime(newTime);
  };

  return (
    <div className="sds-audio-player-card" data-url={url}>
      <audio
        key={url}
        ref={audioRef}
        src={url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />
      <div className="sds-audio-info">
        <button 
          className={`sds-audio-play-btn ${isPlaying ? 'is-playing' : ''}`}
          onClick={() => setIsPlaying(!isPlaying)}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="4" y="4" width="4" height="16" /><rect x="16" y="4" width="4" height="16" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="5 3 19 12 5 21" /></svg>
          )}
        </button>
        <div style={{ flex: 1 }}>
          <div className="sds-audio-title">{title}</div>
          <div className="sds-audio-desc">{description}</div>
        </div>
        {/* Animated wave bars */}
        <div className={`sds-audio-waves ${isPlaying ? 'active' : ''}`}>
          <span className="wave-bar wb-1" />
          <span className="wave-bar wb-2" />
          <span className="wave-bar wb-3" />
          <span className="wave-bar wb-4" />
        </div>
      </div>
      <div className="sds-audio-slider-row">
        <span className="sds-audio-time">{formatTime(currentTime)}</span>
        <div className="sds-audio-progress-track" onClick={handleTrackClick}>
          <div className="sds-audio-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="sds-audio-time">{formatTime(duration)}</span>
      </div>
    </div>
  );
}

/**
 * SdsVideoPlayer renders an interactive custom styled glassmorphism video player.
 * Supports: YouTube (IFrame API â€“ custom controls only), Vimeo, and native HTML5.
 */
function SdsVideoPlayer({ title = 'Video Presentation', description = 'Lesson explanation video', url = '' }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const controlsTimeoutRef = useRef(null);

  const getYoutubeEmbedUrl = (videoUrl) => {
    if (!videoUrl) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = videoUrl.match(regExp);
    if (match && match[2].length === 11) {
      return `https://www.youtube.com/embed/${match[2]}`;
    }
    return null;
  };

  const getVimeoEmbedUrl = (videoUrl) => {
    if (!videoUrl) return null;
    const regExp = /vimeo\.com\/(?:video\/)?([0-9]+)/;
    const match = videoUrl.match(regExp);
    if (match) {
      return `https://player.vimeo.com/video/${match[1]}`;
    }
    return null;
  };

  const ytEmbed = getYoutubeEmbedUrl(url);
  const vimeoEmbed = getVimeoEmbedUrl(url);
  const isYoutube = !!ytEmbed;
  const isVimeo = !!vimeoEmbed;
  const isIframe = isYoutube || isVimeo;

  // â”€â”€ YouTube IFrame API via postMessage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const iframeRef = useRef(null);
  const ytReadyRef = useRef(false);
  const ytDurationRef = useRef(0);
  const ytPollRef = useRef(null);

  const ytSend = (func, args, id) => {
    if (!iframeRef.current) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args: args ?? [], id: id ?? func }),
        '*'
      );
    } catch (_) {}
  };

  // Listen for YT API messages (state changes, time updates, duration)
  useEffect(() => {
    if (!isYoutube) return;
    const onMsg = (e) => {
      let data;
      try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!data) return;

      // 1. Handle standard infoDelivery containing full state (duration, currentTime, playerState)
      if (data.event === 'infoDelivery' && data.info && typeof data.info === 'object') {
        const info = data.info;
        if (typeof info.duration === 'number' && info.duration > 0) {
          ytDurationRef.current = info.duration;
          setDuration(info.duration);
        }
        if (typeof info.currentTime === 'number') {
          const ct = info.currentTime;
          setCurrentTime(ct);
          if (ytDurationRef.current > 0) {
            setProgress((ct / ytDurationRef.current) * 100);
          }
        }
        if (info.playerState !== undefined) {
          const state = info.playerState;
          if (state === 1) {
            setIsPlaying(true);
          } else if (state === 2 || state === 0) {
            setIsPlaying(false);
            if (state === 0) { setProgress(0); setCurrentTime(0); }
          }
        }
      }

      // 2. Handle state change command callbacks
      if (data.event === 'onStateChange') {
        const state = data.info;
        if (state === 1) {
          setIsPlaying(true);
          // Start polling for time
          if (ytPollRef.current) clearInterval(ytPollRef.current);
          ytPollRef.current = setInterval(() => {
            ytSend('getCurrentTime', []);
          }, 500);
        } else if (state === 2 || state === 0) {
          setIsPlaying(false);
          if (ytPollRef.current) { clearInterval(ytPollRef.current); ytPollRef.current = null; }
          if (state === 0) { setProgress(0); setCurrentTime(0); }
        }
      }

      // 3. getDuration on ready
      if (data.event === 'onReady') {
        ytReadyRef.current = true;
        ytSend('getDuration', []);
      }

      // 4. Handle exact method return callbacks matching the sent command id
      if (typeof data.info === 'number') {
        if (data.id === 'getDuration') {
          ytDurationRef.current = data.info;
          setDuration(data.info);
        } else if (data.id === 'getCurrentTime') {
          const ct = data.info;
          setCurrentTime(ct);
          if (ytDurationRef.current > 0) {
            setProgress((ct / ytDurationRef.current) * 100);
          }
        } else {
          // Fallback if no command ID is matched (e.g. legacy systems)
          if (ytReadyRef.current && ytDurationRef.current === 0 && data.info > 0) {
            ytDurationRef.current = data.info;
            setDuration(data.info);
          } else if (ytDurationRef.current > 0) {
            const ct = data.info;
            setCurrentTime(ct);
            setProgress((ct / ytDurationRef.current) * 100);
          }
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('message', onMsg);
      if (ytPollRef.current) clearInterval(ytPollRef.current);
    };
  }, [isYoutube]);

  // â”€â”€ Unified play / pause â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    if (isYoutube) {
      if (isPlaying) { ytSend('pauseVideo'); setIsPlaying(false); }
      else           { ytSend('playVideo');  setIsPlaying(true); }
      return;
    }
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause(); setIsPlaying(false);
    } else {
      videoRef.current.play().catch(err => console.warn('Video playback failed:', err));
      setIsPlaying(true);
    }
  };

  const handleVideoPlay  = () => setIsPlaying(true);
  const handleVideoPause = () => setIsPlaying(false);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      const dur = videoRef.current.duration || 0;
      setCurrentTime(cur);
      if (dur > 0) setProgress((cur / dur) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration || 0);
  };

  const handleEnded = () => { setIsPlaying(false); setProgress(0); setCurrentTime(0); };

  const formatTime = (secs) => {
    if (isNaN(secs) || !isFinite(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // â”€â”€ Seek â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct  = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (isYoutube) {
      if (!ytDurationRef.current) return;
      const newTime = pct * ytDurationRef.current;
      ytSend('seekTo', [newTime, true]);
      setCurrentTime(newTime);
      setProgress(pct * 100);
    } else {
      if (!videoRef.current || !duration) return;
      const newTime = pct * duration;
      videoRef.current.currentTime = newTime;
      setProgress(pct * 100);
      setCurrentTime(newTime);
    }
  };

  // â”€â”€ Volume â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (isYoutube) {
      ytSend('setVolume', [Math.round(val * 100)]);
      if (val === 0) { ytSend('mute'); setIsMuted(true); }
      else { ytSend('unMute'); setIsMuted(false); }
    } else if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted  = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (isYoutube) {
      if (nextMuted) ytSend('mute'); else ytSend('unMute');
    } else if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) videoRef.current.volume = volume || 1;
    }
  };

  // â”€â”€ Playback speed â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleSpeedChange = (rate) => {
    setPlaybackRate(rate);
    if (isYoutube) {
      ytSend('setPlaybackRate', [rate]);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSpeedMenu(false);
  };

  // â”€â”€ Fullscreen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleFullscreen = (e) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => console.warn('Fullscreen failed:', err));
    } else {
      document.exitFullscreen();
    }
  };

  // â”€â”€ Controls auto-hide â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const resetControlsTimeout = () => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setControlsVisible(false);
        setShowSpeedMenu(false);
      }, 2500);
    }
  };

  useEffect(() => {
    resetControlsTimeout();
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isPlaying]);

  const handleMouseMove  = () => resetControlsTimeout();
  const handleMouseLeave = () => {
    if (isPlaying) { setControlsVisible(false); setShowSpeedMenu(false); }
  };

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // â”€â”€ Reset when URL changes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    setIsPlaying(false); setProgress(0); setCurrentTime(0);
    setDuration(0); setPlaybackRate(1); setIsMuted(false); setVolume(1);
    ytReadyRef.current = false; ytDurationRef.current = 0;
    if (ytPollRef.current) { clearInterval(ytPollRef.current); ytPollRef.current = null; }
  }, [url]);

  // â”€â”€ Build YouTube src with API flags â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const ytSrc = ytEmbed
    ? `${ytEmbed}?enablejsapi=1&controls=0&disablekb=1&modestbranding=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`
    : null;

  return (
    <div className="sds-video-player-card" data-url={url}>
      <div className="sds-video-title">{title}</div>
      {description && <div className="sds-video-desc">{description}</div>}
      <div
        ref={containerRef}
        className="sds-video-wrapper"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: 'pointer' }}
      >
        {/* â”€â”€ Video surface â”€â”€ */}
        {isYoutube ? (
          <>
            <iframe
              ref={iframeRef}
              src={ytSrc}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{ pointerEvents: 'none' }}
            />
            {/* Transparent overlay: captures clicks & mouse for our controls */}
            <div
              style={{
                position: 'absolute', inset: 0, zIndex: 1,
                background: 'transparent', cursor: 'pointer',
              }}
              onClick={togglePlay}
              onMouseMove={handleMouseMove}
            />
          </>
        ) : isVimeo ? (
          <iframe
            src={vimeoEmbed}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            key={url}
            ref={videoRef}
            src={url}
            preload="metadata"
            className="sds-video-element"
            onPlay={handleVideoPlay}
            onPause={handleVideoPause}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        )}

        {/* â”€â”€ Big play-button overlay (native video only, when paused) â”€â”€ */}
        {!isIframe && !isPlaying && (
          <div
            className="sds-video-overlay"
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,0,0,0.4)', transition: 'all 0.3s ease', zIndex: 2,
            }}
          >
            <div
              className="sds-video-play-icon"
              style={{
                width: '60px', height: '60px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.9)', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 15px rgba(0,0,0,0.3)', transition: 'all 0.2s ease',
                color: 'var(--accent, #3b82f6)',
              }}
            >
              <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" style={{ marginLeft: '4px' }}>
                <polygon points="5 3 19 12 5 21" />
              </svg>
            </div>
          </div>
        )}

        {/* â”€â”€ Big play-button overlay for YouTube when paused â”€â”€ */}
        {isYoutube && !isPlaying && (
          <div
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 2, pointerEvents: 'none',
            }}
          >
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.88)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
              color: 'var(--accent, #1D4ED8)',
            }}>
              <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" style={{ marginLeft: '4px' }}>
                <polygon points="5 3 19 12 5 21" />
              </svg>
            </div>
          </div>
        )}

        {/* â”€â”€ Custom Controls Bar (shown for all video types) â”€â”€ */}
        <div
          className={`sds-video-controls-bar ${controlsVisible ? 'visible' : ''}`}
          style={{ zIndex: 3 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Progress Bar */}
          <div className="sds-video-progress-container" onClick={handleSeek}>
            <div className="sds-video-progress-track">
              <div className="sds-video-progress-fill" style={{ width: `${progress}%` }} />
              <div className="sds-video-progress-handle" style={{ left: `${progress}%` }} />
            </div>
          </div>

          {/* Button Row */}
          <div className="sds-video-controls-row">
            {/* Left */}
            <div className="sds-video-controls-group">
              <button className="sds-video-control-btn" onClick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <rect x="5" y="3" width="4" height="18" rx="1" />
                    <rect x="15" y="3" width="4" height="18" rx="1" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <polygon points="6 3 20 12 6 21" />
                  </svg>
                )}
              </button>

              {/* Volume */}
              <div className="sds-video-volume-container">
                <button className="sds-video-control-btn" onClick={toggleMute} title={isMuted ? 'Unmute' : 'Mute'}>
                  {isMuted || volume === 0 ? (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <line x1="22" y1="9" x2="16" y2="15" /><line x1="16" y1="9" x2="22" y2="15" />
                    </svg>
                  ) : volume < 0.5 ? (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  )}
                </button>
                <input
                  type="range" min="0" max="1" step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="sds-video-volume-slider"
                />
              </div>

              {/* Time */}
              <span className="sds-video-time-display">
                {formatTime(currentTime)} / {formatTime(isYoutube ? ytDurationRef.current : duration)}
              </span>
            </div>

            {/* Right */}
            <div className="sds-video-controls-group">
              {/* Speed */}
              <div className="sds-video-speed-container">
                <button
                  className={`sds-video-control-btn sds-video-speed-btn ${showSpeedMenu ? 'active' : ''}`}
                  onClick={(e) => { e.stopPropagation(); setShowSpeedMenu(!showSpeedMenu); }}
                  title="Playback Speed"
                >
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ transition: 'transform 0.4s ease', transform: showSpeedMenu ? 'rotate(45deg)' : 'none' }}>
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1-1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>
                {showSpeedMenu && (
                  <div className="sds-video-speed-menu">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                      <div
                        key={rate}
                        className={`sds-video-speed-item ${playbackRate === rate ? 'active' : ''}`}
                        onClick={() => handleSpeedChange(rate)}
                      >
                        <span>{rate === 1 ? 'Normal' : `${rate}Ã—`}</span>
                        {playbackRate === rate && <span className="sds-speed-checkmark">âœ“</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fullscreen */}
              <button className="sds-video-control-btn" onClick={toggleFullscreen} title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
                {isFullscreen ? (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 14h6v6m10-6h-6v6M4 10h6V4m10 6h-6V4" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * SdsFileDownload renders an interactive download card with extension detection.
 */
function SdsFileDownload({ title = 'Document File', description = 'Downloadable resources', url = '' }) {
  const getFileExtension = (fileUrl, fileTitle) => {
    if (!fileUrl) return '';
    const parts = fileUrl.split('/');
    const filename = parts[parts.length - 1];
    const dotIndex = filename.lastIndexOf('.');
    if (dotIndex !== -1) {
      return filename.substring(dotIndex + 1).toLowerCase();
    }
    const titleParts = fileTitle.split('.');
    if (titleParts.length > 1) {
      return titleParts[titleParts.length - 1].toLowerCase();
    }
    return '';
  };

  const getFileIcon = (ext) => {
    switch (ext) {
      case 'pdf': return 'ðŸ“•';
      case 'doc':
      case 'docx': return 'ðŸ“˜';
      case 'xls':
      case 'xlsx': return 'ðŸ“—';
      case 'ppt':
      case 'pptx': return 'ðŸ“™';
      case 'zip':
      case 'rar':
      case '7z':
      case 'tar':
      case 'gz': return 'ðŸ—œï¸';
      case 'txt':
      case 'md': return 'ðŸ“';
      case 'csv': return 'ðŸ“Š';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
      case 'webp': return 'ðŸ–¼ï¸';
      default: return 'ðŸ“„';
    }
  };

  const ext = getFileExtension(url, title);
  const icon = getFileIcon(ext);
  const extLabel = ext ? ext.toUpperCase() : 'FILE';

  return (
    <div className="sds-file-download-card" data-url={url}>
      <div className="sds-file-download-icon">
        {icon}
      </div>
      <div className="sds-file-download-info">
        <div className="sds-file-download-title" title={title}>{title}</div>
        <div className="sds-file-download-desc" title={description}>{description}</div>
        <div className="sds-file-download-meta">{extLabel} Document</div>
      </div>
      <a 
        href={url} 
        download
        target="_blank" 
        rel="noopener noreferrer" 
        className="sds-file-download-btn"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Download
      </a>
    </div>
  );
}

/**
 * SdsInteractiveMap renders a beautifully responsive interactive clustering region map.
 */
function SdsInteractiveMap({ title = 'Global Cluster Status' }) {
  const [activeRegion, setActiveRegion] = useState('us-east');

  const regions = {
    'us-east': { name: 'US-East (N. Virginia)', latency: '8 ms', load: '42%', activeNodes: '2,400', status: 'Healthy' },
    'us-west': { name: 'US-West (Oregon)', latency: '18 ms', load: '68%', activeNodes: '1,280', status: 'Healthy' },
    'eu-west': { name: 'EU-West (Frankfurt)', latency: '32 ms', load: '89%', activeNodes: '3,800', status: 'High Load' },
    'ap-south': { name: 'AP-South (Mumbai)', latency: '92 ms', load: '12%', activeNodes: '850', status: 'Idle' },
    'sa-east': { name: 'SA-East (SÃ£o Paulo)', latency: '122 ms', load: '55%', activeNodes: '600', status: 'Healthy' }
  };

  const selectedData = regions[activeRegion] || regions['us-east'];

  return (
    <div className="sds-interactive-map-block">
      <div className="sds-map-title">{title}</div>
      <div className="sds-map-grid-layout">
        {/* SVG Nodes map */}
        <div className="sds-svg-map-wrapper">
          <svg viewBox="0 0 400 220" className="sds-world-svg">
            <rect width="100%" height="100%" fill="none" />
            
            {/* Dashed interconnect lines */}
            <path d="M 80 80 Q 160 50 220 80 T 320 120" fill="none" stroke="var(--sds-accent)" strokeOpacity={0.3} strokeWidth={1.5} strokeDasharray="4 4" />
            <path d="M 80 80 L 100 160 L 320 120" fill="none" stroke="var(--sds-accent)" strokeOpacity={0.3} strokeWidth={1.5} strokeDasharray="4 4" />

            {/* Region Dots */}
            {/* US-East */}
            <circle 
              cx={120} cy={80} r={activeRegion === 'us-east' ? 9 : 6} 
              fill={activeRegion === 'us-east' ? 'var(--sds-accent)' : '#9CA3AF'} 
              className="sds-map-node-trigger"
              onClick={() => setActiveRegion('us-east')}
            />
            <text x={120} y={65} textAnchor="middle" className="sds-map-node-text">US-EAST</text>

            {/* US-West */}
            <circle 
              cx={60} cy={95} r={activeRegion === 'us-west' ? 9 : 6} 
              fill={activeRegion === 'us-west' ? 'var(--sds-accent)' : '#9CA3AF'} 
              className="sds-map-node-trigger"
              onClick={() => setActiveRegion('us-west')}
            />
            <text x={60} y={115} textAnchor="middle" className="sds-map-node-text">US-WEST</text>

            {/* EU-West */}
            <circle 
              cx={220} cy={75} r={activeRegion === 'eu-west' ? 9 : 6} 
              fill={activeRegion === 'eu-west' ? '#EF4444' : '#9CA3AF'} 
              className="sds-map-node-trigger"
              onClick={() => setActiveRegion('eu-west')}
            />
            <text x={220} y={60} textAnchor="middle" className="sds-map-node-text">EU-WEST</text>

            {/* AP-South */}
            <circle 
              cx={300} cy={110} r={activeRegion === 'ap-south' ? 9 : 6} 
              fill={activeRegion === 'ap-south' ? 'var(--sds-accent)' : '#9CA3AF'} 
              className="sds-map-node-trigger"
              onClick={() => setActiveRegion('ap-south')}
            />
            <text x={300} y={130} textAnchor="middle" className="sds-map-node-text">AP-SOUTH</text>

            {/* SA-East */}
            <circle 
              cx={130} cy={165} r={activeRegion === 'sa-east' ? 9 : 6} 
              fill={activeRegion === 'sa-east' ? 'var(--sds-accent)' : '#9CA3AF'} 
              className="sds-map-node-trigger"
              onClick={() => setActiveRegion('sa-east')}
            />
            <text x={130} y={185} textAnchor="middle" className="sds-map-node-text">SA-EAST</text>
          </svg>
        </div>

        {/* Region stats deck */}
        <div className="sds-map-stats-panel">
          <div className="sds-stats-panel-header">
            <span className="sds-stats-region-title">{selectedData.name}</span>
            <span className={`sds-stats-status-badge ${selectedData.status === 'High Load' ? 'status-danger' : 'status-ok'}`}>
              {selectedData.status}
            </span>
          </div>
          <div className="sds-stats-panel-rows">
            <div className="sds-stats-row">
              <span className="sds-stats-row-lbl">Avg Latency</span>
              <span className="sds-stats-row-val">{selectedData.latency}</span>
            </div>
            <div className="sds-stats-row">
              <span className="sds-stats-row-lbl">CPU Load</span>
              <span className="sds-stats-row-val">{selectedData.load}</span>
            </div>
            <div className="sds-stats-row">
              <span className="sds-stats-row-lbl">Active Hosts</span>
              <span className="sds-stats-row-val">{selectedData.activeNodes}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * SdsToggleBlock — a component to isolate the toggle block state and hooks
 * avoiding Rules of Hooks violations in nested helper functions.
 */
function SdsToggleBlock({ block, blockId, isOpen, onToggle, renderBlock, localStyle }) {
  const toggleContentRef = useRef(null);

  useEffect(() => {
    if (isOpen && toggleContentRef.current) {
      renderMathInElement(toggleContentRef.current);
    }
  }, [isOpen]);

  return (
    <div className="sds-toggle-container" style={localStyle}>
      <div
        className="sds-toggle-header"
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onToggle(); }}
      >
        <svg className="sds-toggle-chevron" style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', marginRight: 8, color: 'var(--text-muted)' }} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
        <span>{block.title || 'Show Details'}</span>
      </div>
      {isOpen && (
        <div ref={toggleContentRef} className="sds-toggle-content animate-slide-down">
          {block.content && <RichTextRenderer text={block.content} />}
          {(block.blocks || []).map((sub, i) => renderBlock(sub, i, `${blockId}_toggle`))}
        </div>
      )}
    </div>
  );
}

/**
 * DocumentRenderer renders a structured study document from its blocks (SDS v2).
 * Supports recursive layouts, dynamic TOC compilation, watermarks, forms, maps, and audio.
 */
export default function DocumentRenderer({ 
  documentData, 
  onWidgetProgress,
  renderQuiz, 
  renderMatching,
  onLog,
  creatorId
}) {
  const { title, description, blocks = [], themeColor, style = {}, watermarkText } = documentData || {};
  const docContainerRef = useRef(null);

  const [mediaLookup, setMediaLookup] = useState({});

  // 1. Fetch remote media mappings for the creator from Supabase
  useEffect(() => {
    if (!creatorId) return;
    async function fetchMappings() {
      try {
        const { data, error } = await supabase
          .from('creator_media')
          .select('media_id, url')
          .eq('creator_id', creatorId);
        
        if (!error && data) {
          const lookup = {};
          data.forEach(item => {
            lookup[item.media_id.toUpperCase()] = item.url;
          });
          setMediaLookup(prev => ({ ...lookup, ...prev }));
        }
      } catch (err) {
        console.error('Error fetching creator media mappings:', err);
      }
    }
    fetchMappings();
  }, [creatorId]);

  // 2. Load local fallback mappings (backward-compatibility / local preview)
  useEffect(() => {
    const loadLocalMedia = () => {
      try {
        const localMedia = localStorage.getItem('strata_uploaded_media');
        if (localMedia) {
          const parsed = JSON.parse(localMedia);
          const localLookup = {};
          parsed.forEach(item => {
            if (item.id) {
              localLookup[item.id.toUpperCase()] = item.url;
            }
          });
          setMediaLookup(prev => ({ ...prev, ...localLookup }));
        }
      } catch (e) {
        console.warn("Failed to load local media lookup fallback:", e);
      }
    };

    loadLocalMedia();

    // Listen to changes in localStorage (including same tab custom storage events)
    const handleStorageChange = (e) => {
      if (e.key === 'strata_uploaded_media') {
        loadLocalMedia();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // 3. Recursively resolve 4-character alphanumeric media IDs to absolute URLs
  const resolvedBlocks = useMemo(() => {
    if (!blocks || blocks.length === 0) return [];
    if (!mediaLookup || Object.keys(mediaLookup).length === 0) return blocks;

    const resolveUrlValue = (urlVal) => {
      if (!urlVal) return urlVal;
      const key = urlVal.toUpperCase().trim();
      if (key.length === 4 && /^[0-9A-Z]{4}$/.test(key)) {
        return mediaLookup[key] || urlVal;
      }
      return urlVal;
    };

    const resolveBlockUrls = (blocksList) => {
      return blocksList.map(b => {
        let updated = { ...b };
        if (updated.url) {
          updated.url = resolveUrlValue(updated.url);
        }
        if (updated.blocks) {
          updated.blocks = resolveBlockUrls(updated.blocks);
        }
        if (updated.cols) {
          updated.cols = updated.cols.map(resolveBlockUrls);
        }
        if (updated.items) {
          updated.items = updated.items.map(item => ({
            ...item,
            blocks: item.blocks ? resolveBlockUrls(item.blocks) : undefined
          }));
        }
        return updated;
      });
    };

    return resolveBlockUrls(blocks);
  }, [blocks, mediaLookup]);

  useEffect(() => {
    if (docContainerRef.current) {
      renderMathInElement(docContainerRef.current);
    }
  });

  // Form submission state
  const [formValues, setFormValues] = useState({});
  const [formSubmitted, setFormSubmitted] = useState(false);

  // Checked items checklist state
  const [checkedStates, setCheckedStates] = useState({});
  
  // Grid sort & filter search states
  const [gridSort, setGridSort] = useState({});
  const [gridSearch, setGridSearch] = useState({});

  // Tab Index Vocabulary Letter filter state
  const [activeLetterFilter, setActiveLetterFilter] = useState('ALL');

  // Stepper active step state (keyed by blockId)
  const [stepperStates, setStepperStates] = useState({});

  // Toggle open/closed state (keyed by blockId)
  const [toggleStates, setToggleStates] = useState({});

  // Dynamic headings scanner for automatic TOC construction
  const documentHeadingsList = useMemo(() => {
    const list = [];
    const scan = (blocksList) => {
      for (const b of blocksList) {
        if (b.type === 'heading' && b.level <= 3) {
          list.push({ text: b.text, level: b.level });
        }
        if (b.blocks) scan(b.blocks);
        if (b.cols) b.cols.forEach(scan);
        if (b.items) b.items.forEach(item => { if (item.blocks) scan(item.blocks); });
      }
    };
    scan(resolvedBlocks);
    return list;
  }, [resolvedBlocks]);

  // Check if form elements exist to render a submit bar
  const hasFormFields = useMemo(() => {
    const scan = (blocksList) => {
      for (const b of blocksList) {
        if (b.type === 'form-field') return true;
        if (b.blocks && scan(b.blocks)) return true;
        if (b.cols) {
          for (const col of b.cols) {
            if (scan(col)) return true;
          }
        }
        if (b.items) {
          for (const item of b.items) {
            if (item.blocks && scan(item.blocks)) return true;
          }
        }
      }
      return false;
    };
    return scan(resolvedBlocks);
  }, [resolvedBlocks]);

  // Custom theme styling applied dynamically as CSS variables
  const styleVariables = useMemo(() => {
    const primaryColor = themeColor || style.textColor || '#3B82F6';
    
    let opaqueColor = 'rgba(59, 130, 246, 0.08)';
    if (primaryColor.startsWith('#')) {
      const r = parseInt(primaryColor.slice(1, 3), 16);
      const g = parseInt(primaryColor.slice(3, 5), 16);
      const b = parseInt(primaryColor.slice(5, 7), 16);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        opaqueColor = `rgba(${r}, ${g}, ${b}, 0.06)`;
      }
    }

    return {
      '--sds-accent': primaryColor,
      '--sds-accent-opaque': opaqueColor,
      ...(style.fontFamily === 'serif' ? { '--font-sans': 'Georgia, serif' } : {}),
      ...(style.fontFamily === 'editorial' ? { '--font-display': '"Fraunces", serif' } : {}),
      ...style
    };
  }, [themeColor, style]);

  const handleWidgetScore = (blockId, score, maxScore) => {
    onWidgetProgress?.(blockId, true, { score, maxScore });
  };

  const handleWidgetComplete = (blockId) => {
    onWidgetProgress?.(blockId, true);
  };

  const handleChecklistToggle = (blockId, itemKey) => {
    const key = `${blockId}-${itemKey}`;
    setCheckedStates(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFormValueChange = (blockId, val) => {
    setFormValues(prev => ({ ...prev, [blockId]: val }));
  };

  // Main Recursive Block Renderer
  const renderBlock = (block, index, blockParentId = '') => {
    const blockId = block.id || `${blockParentId || 'block'}_${index}`;
    const customProps = block.props || block.customProps || {};
    
    const localStyle = {
      ...(customProps.align ? { textAlign: customProps.align } : {}),
      ...(customProps.themeColor ? { '--sds-accent': customProps.themeColor } : {}),
      ...(customProps.borderColor ? { borderColor: customProps.borderColor } : {}),
      ...(customProps.backgroundColor ? { backgroundColor: customProps.backgroundColor } : {}),
      ...(customProps.padding ? { padding: customProps.padding === 'none' ? '0' : `var(--space-${customProps.padding})` } : {}),
      ...(customProps.margin ? { margin: customProps.margin === 'none' ? '0' : `var(--space-${customProps.margin})` } : {}),
      ...customProps.customStyle
    };

    switch (block.type) {
      // â”€â”€ Typography & Text Structure â”€â”€
      case 'heading': {
        const LevelTag = block.level === 6 ? 'h6' : block.level === 5 ? 'h5' : block.level === 4 ? 'h4' : block.level === 3 ? 'h3' : block.level === 2 ? 'h2' : 'h1';
        const headingAnchorId = block.text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return (
          <div key={blockId} id={headingAnchorId} className={`sds-heading-block sds-heading-${block.level}`} style={localStyle}>
            <LevelTag className="sds-heading-text">
              {block.text}
            </LevelTag>
            {block.subtitle && <span className="sds-heading-subtitle">{block.subtitle}</span>}
          </div>
        );
      }

      case 'text': {
        const leadClass = block.lead ? 'sds-lead-paragraph' : '';
        const dropCapClass = block.dropCap ? 'sds-drop-cap' : '';
        return (
          <div key={blockId} className={`sds-text-block ${leadClass} ${dropCapClass}`.trim()} style={localStyle}>
            <RichTextRenderer text={block.text} />
          </div>
        );
      }

      case 'pull-quote':
        return (
          <div key={blockId} className="sds-pull-quote-block" style={localStyle}>
            <div className="sds-pull-quote-inner">
              <svg className="sds-pull-quote-svg-top" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>
              <blockquote className="sds-pull-quote-text">
                <RichTextRenderer text={block.text} className="inline-renderer" />
              </blockquote>
              {block.attribution && <cite className="sds-pull-quote-citation">â€” {block.attribution}</cite>}
            </div>
          </div>
        );

      case 'footnote-list':
        return (
          <div key={blockId} className="sds-footnotes-block" style={localStyle}>
            <div className="sds-footnotes-divider" />
            <h5 className="sds-footnotes-title">Footnotes</h5>
            <ol className="sds-footnotes-list">
              {(block.notes || []).map((note, idx) => (
                <li key={note.id || idx} className="sds-footnote-item" id={`fn-${note.id}`}>
                  <span className="sds-footnote-marker">[{note.label || idx + 1}]</span>
                  <RichTextRenderer text={note.text} className="inline-renderer" />
                </li>
              ))}
            </ol>
          </div>
        );

      case 'keynote':
        return (
          <KeynoteBlock 
            key={blockId}
            question={block.question || 'Question'}
            answer={block.answer || 'Answer'}
          />
        );

      case 'sandbox':
        return (
          <SandboxBlock
            key={blockId}
            html={block.html}
            url={block.url}
            title={block.title}
            height={block.height}
          />
        );

      // â”€â”€ Lists â”€â”€
      case 'list': {
        const isChecklist = block.listType === 'checklist';
        const isNumbered = block.listType === 'number';
        const ListTag = isNumbered ? 'ol' : 'ul';
        const listClass = isChecklist ? 'sds-list-checklist' : isNumbered ? 'sds-list-numbered' : 'sds-list-bullet';

        const renderItems = (itemsList, listPrefix = '') => {
          return (itemsList || []).map((item, idx) => {
            const itemKey = `${listPrefix}${idx}`;
            const itemText = typeof item === 'object' ? item.text : item;
            const isChecked = typeof item === 'object' ? (checkedStates[`${blockId}-${itemKey}`] !== undefined ? checkedStates[`${blockId}-${itemKey}`] : !!item.checked) : false;
            
            return (
              <li 
                key={itemKey} 
                className={`sds-list-item ${isChecklist ? 'is-checklist-item' : ''} ${isChecked ? 'is-checked' : ''}`}
              >
                {isChecklist ? (
                  <div className="sds-checklist-row">
                    <input 
                      type="checkbox" 
                      checked={isChecked} 
                      onChange={() => handleChecklistToggle(blockId, itemKey)}
                      className="sds-checkbox-input"
                      id={`check-${blockId}-${itemKey}`}
                    />
                    <label htmlFor={`check-${blockId}-${itemKey}`} className="sds-checkbox-label">
                      <RichTextRenderer text={itemText} />
                    </label>
                  </div>
                ) : (
                  <RichTextRenderer text={itemText} />
                )}
                {typeof item === 'object' && item.subItems && (
                  <ul className="sds-list-sublist">
                    {renderItems(item.subItems, `${itemKey}-`)}
                  </ul>
                )}
              </li>
            );
          });
        };

        return (
          <div key={blockId} className="sds-list-block" style={localStyle}>
            <ListTag className={`sds-list-element ${listClass}`}>
              {renderItems(block.items)}
            </ListTag>
          </div>
        );
      }

      case 'definition-list':
        return (
          <div key={blockId} className="sds-def-list-block" style={localStyle}>
            <dl className="sds-definition-list">
              {(block.items || []).map((item, idx) => (
                <div key={idx} className="sds-def-item">
                  <dt className="sds-def-term">{item.term}</dt>
                  <dd className="sds-def-desc"><RichTextRenderer text={item.description} /></dd>
                </div>
              ))}
            </dl>
          </div>
        );

      case 'timeline':
        return (
          <div key={blockId} className="sds-timeline-block" style={localStyle}>
            <div className="sds-timeline-track">
              {(block.items || []).map((item, idx) => {
                const itemColor = item.color || 'var(--sds-accent, #3B82F6)';
                const hasIcon = !!item.icon;
                return (
                  <div key={idx} className="sds-timeline-item" style={{ '--node-accent': itemColor }}>
                    <div className={`sds-timeline-node ${hasIcon ? 'has-icon' : ''}`} style={{ borderColor: itemColor }}>
                      {hasIcon ? (
                        <span className="sds-timeline-node-icon">{item.icon}</span>
                      ) : (
                        <span className="sds-timeline-node-dot" style={{ backgroundColor: itemColor }} />
                      )}
                    </div>
                    <div className="sds-timeline-content-card">
                      <span className="sds-timeline-date" style={{ color: itemColor }}>
                        {item.date}
                      </span>
                      <h4 className="sds-timeline-title">{item.title}</h4>
                      <div className="sds-timeline-text">
                        <RichTextRenderer text={item.content} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      // â”€â”€ Boxes & Callouts â”€â”€
      case 'callout-box': {
        const boxTypeDefaults = {
          info: { color: '#3B82F6', icon: 'ðŸ’¡' },
          tip: { color: '#10B981', icon: 'âœ¨' },
          warning: { color: '#F59E0B', icon: 'âš ï¸' },
          caution: { color: '#EF4444', icon: 'ðŸ”¸' },
          danger: { color: '#DC2626', icon: 'ðŸš¨' },
          note: { color: '#71717A', icon: 'ðŸ“„' },
          quote: { color: '#ABA79F', icon: 'â€œ' },
          example: { color: '#8B5CF6', icon: 'ðŸ”¬' },
          summary: { color: '#EC4899', icon: 'ðŸ' },
          takeaway: { color: '#141210', icon: 'ðŸ”‘' },
          'did-you-know': { color: '#06B6D4', icon: 'â“' }
        };

        const boxType = (block.boxType || 'info').toLowerCase();
        const fallback = boxTypeDefaults[boxType] || boxTypeDefaults.info;
        
        const accentColor = block.color || fallback.color;
        const icon = block.icon || fallback.icon;
        const titleLabel = block.title || boxType.toUpperCase().replace('-', ' ');
        const isSidebar = !!block.sidebar;
        
        const combinedStyle = {
          '--callout-accent': accentColor,
          ...localStyle
        };

        return (
          <div 
            key={blockId} 
            className={`sds-callout-block ${isSidebar ? 'is-sidebar-card' : ''}`}
            style={combinedStyle}
          >
            <div className="sds-callout-header">
              <span className="sds-callout-icon-badge">{icon}</span>
              <span className="sds-callout-title">{titleLabel}</span>
            </div>
            <div className="sds-callout-body">
              <RichTextRenderer text={block.content} />
            </div>
          </div>
        );
      }

      // â”€â”€ Media & Visuals â”€â”€
      case 'image':
      case 'media': {
        const isScreenshot = block.mediaType === 'screenshot' || block.type === 'image' && block.url?.includes('screenshot');
        const widthVal = block.width || '100%';
        const frameClass = isScreenshot ? 'is-screenshot-frame' : '';
        const isPrompt = isPromptUrl(block.url);
        
        return (
          <div key={blockId} className="sds-image-block" style={{ ...localStyle, width: widthVal }}>
            {isPrompt ? (
              <div className="sds-prompt-placeholder is-image">
                <span className="sds-prompt-icon">ðŸ–¼ï¸</span>
                <div className="sds-prompt-details">
                  <div className="sds-prompt-title">Pending Image Upload</div>
                  <div className="sds-prompt-desc">"{block.url}"</div>
                </div>
              </div>
            ) : (
              <div className={`sds-image-wrapper ${frameClass}`}>
                {isScreenshot && (
                  <div className="sds-screenshot-browser-bar">
                    <span className="sds-dot sds-dot-red" />
                    <span className="sds-dot sds-dot-yellow" />
                    <span className="sds-dot sds-dot-green" />
                    <div className="sds-browser-address-bar">{block.url ? block.url.split('/').pop() : 'study_material.jpg'}</div>
                  </div>
                )}
                {block.mermaid ? (
                  <div className="sds-diagram-container">
                    <pre className="sds-mermaid-source"><code>{block.mermaid}</code></pre>
                    <div className="sds-diagram-placeholder-note">Interactive Diagram visualization source code.</div>
                  </div>
                ) : (
                  <img src={block.url} alt={block.caption || 'Study material'} />
                )}
              </div>
            )}
            {block.caption && (
              <div className="sds-image-caption">
                {block.caption}
              </div>
            )}
          </div>
        );
      }

      // â”€â”€ Data Display â”€â”€
      case 'table':
        return (
          <div key={blockId} className="sds-table-responsive" style={localStyle}>
            <table className="sds-table">
              {block.headers && (
                <thead>
                  <tr>
                    {block.headers.map((h, i) => (
                      <th key={i}>{h}</th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {(block.rows || []).map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={block.colStyles?.[cIdx]}>
                        <RichTextRenderer text={cell} className="inline-renderer" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'comparison-table':
        return (
          <div key={blockId} className="sds-table-responsive" style={localStyle}>
            <table className="sds-table sds-table-comparison">
              <thead>
                <tr>
                  <th>Features</th>
                  {(block.columns || []).map((col, idx) => (
                    <th key={idx} className={col.isPrimary ? 'is-primary-column' : ''}>
                      {col.title}
                      {col.isPrimary && <span className="sds-primary-col-badge">Best Choice</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(block.features || []).map((feat, fIdx) => (
                  <tr key={fIdx}>
                    <td className="sds-comparison-feature-name">{feat}</td>
                    {(block.columns || []).map((col, cIdx) => {
                      const val = col.values[fIdx];
                      const isBool = typeof val === 'boolean';
                      return (
                        <td key={cIdx} className={`sds-comparison-cell ${col.isPrimary ? 'is-primary-column' : ''}`}>
                          {isBool ? (
                            val ? (
                              <span className="sds-comp-tick">âœ“</span>
                            ) : (
                              <span className="sds-comp-cross">âœ•</span>
                            )
                          ) : (
                            <RichTextRenderer text={String(val)} className="inline-renderer" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'data-grid': {
        const sort = gridSort[blockId] || {};
        const query = (gridSearch[blockId] || '').toLowerCase();
        
        let filteredRows = [...(block.rows || [])];
        if (query) {
          filteredRows = filteredRows.filter(row => 
            row.some(cell => String(cell).toLowerCase().includes(query))
          );
        }

        if (sort.colIdx !== undefined) {
          filteredRows.sort((a, b) => {
            const valA = String(a[sort.colIdx]).toLowerCase();
            const valB = String(b[sort.colIdx]).toLowerCase();
            if (sort.dir === 'asc') {
              return valA.localeCompare(valB);
            } else {
              return valB.localeCompare(valA);
            }
          });
        }

        const handleSortChange = (colIdx) => {
          setGridSort(prev => {
            const current = prev[blockId] || {};
            const nextDir = current.colIdx === colIdx && current.dir === 'asc' ? 'desc' : 'asc';
            return { ...prev, [blockId]: { colIdx, dir: nextDir } };
          });
        };

        return (
          <div key={blockId} className="sds-data-grid-container" style={localStyle}>
            <div className="sds-data-grid-header-tools">
              <input 
                type="text" 
                placeholder="Filter grid data..." 
                className="sds-data-grid-search"
                value={gridSearch[blockId] || ''}
                onChange={(e) => setGridSearch(prev => ({ ...prev, [blockId]: e.target.value }))}
              />
              <span className="sds-data-grid-count">{filteredRows.length} rows</span>
            </div>
            <div className="sds-table-responsive">
              <table className="sds-table sds-table-grid">
                <thead>
                  <tr>
                    {(block.headers || []).map((h, i) => (
                      <th 
                        key={i} 
                        onClick={() => handleSortChange(i)}
                        className="sds-sortable-th"
                      >
                        <div className="sds-th-flex">
                          {h}
                          <span className="sds-sort-indicator">
                            {sort.colIdx === i ? (sort.dir === 'asc' ? ' â–´' : ' â–¾') : ' â†•'}
                          </span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>
                          <RichTextRenderer text={cell} className="inline-renderer" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case 'chart':
        return (
          <SdsChart 
            key={blockId} 
            chartId={blockId}
            chartType={block.chartType} 
            data={block.data} 
            title={block.title} 
            color={block.color || customProps.themeColor}
          />
        );

      case 'stat-card-group':
        return (
          <div key={blockId} className="sds-stat-cards-grid" style={localStyle}>
            {(block.cards || []).map((card, cIdx) => (
              <div 
                key={cIdx} 
                className="sds-stat-card"
                style={{ borderLeft: `4px solid ${card.color || 'var(--sds-accent)'}` }}
              >
                <div className="sds-stat-label">{card.label}</div>
                <div className="sds-stat-number" style={{ color: card.color || 'var(--text)' }}>
                  {card.number}
                </div>
                {card.trend && (
                  <div className={`sds-stat-trend ${card.trendUp ? 'is-up' : 'is-down'}`}>
                    {card.trendUp ? 'â†‘' : 'â†“'} {card.trend}
                  </div>
                )}
              </div>
            ))}
          </div>
        );

      case 'heatmap': {
        const heatRows = block.rowLabels || [];
        const heatCols = block.colLabels || [];
        const heatVals = block.values || []; // 2D array
        const colorScale = block.colorScale || ['#D1FAE5', '#6EE7B7', '#34D399', '#059669'];

        // If it's a 2D labeled matrix (v3 style)
        if (heatRows.length > 0 && heatCols.length > 0 && heatVals.length > 0) {
          const allValues = heatVals.flat();
          const maxVal = Math.max(...allValues, 1);

          const getColor = (val) => {
            const pct = Math.max(0, Math.min(1, val / maxVal));
            const idx = Math.floor(pct * (colorScale.length - 1));
            return colorScale[Math.min(idx, colorScale.length - 1)];
          };

          return (
            <div key={blockId} className="sds-heatmap-block-card" style={localStyle}>
              {block.title && <div className="sds-heatmap-title">{block.title}</div>}
              <div className="sds-heatmap-matrix-wrapper">
                <table className="sds-heatmap-matrix">
                  <thead>
                    <tr>
                      <th className="sds-heatmap-corner" />
                      {heatCols.map((col, cIdx) => (
                        <th key={cIdx} className="sds-heatmap-col-label">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {heatRows.map((rowLabel, rIdx) => (
                      <tr key={rIdx}>
                        <td className="sds-heatmap-row-label">{rowLabel}</td>
                        {heatCols.map((colName, cIdx) => {
                          const val = heatVals[rIdx]?.[cIdx];
                          if (val === undefined) {
                            return <td key={cIdx} className="sds-heatmap-matrix-cell" style={{ opacity: 0.1, backgroundColor: 'transparent' }} />;
                          }
                          return (
                            <td
                              key={cIdx}
                              className="sds-heatmap-matrix-cell sds-tooltip"
                              style={{ backgroundColor: getColor(val) }}
                              data-tooltip={`${rowLabel} Ã— ${colName}: ${val}`}
                            >
                              <span className="sds-heatmap-matrix-val">{val}</span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sds-heatmap-legend">
                <span>Low</span>
                {colorScale.map((c, i) => (
                  <span key={i} className="legend-box" style={{ background: c }} />
                ))}
                <span>High</span>
              </div>
            </div>
          );
        }

        // Fallback: legacy contribution grid
        const legacyRows = block.rows || 5;
        const legacyCols = block.cols || 12;
        const legacyVals = Array.isArray(heatVals[0]) ? heatVals.flat() : heatVals;

        return (
          <div key={blockId} className="sds-heatmap-block-card" style={localStyle}>
            {block.title && <div className="sds-heatmap-title">{block.title}</div>}
            <div className="sds-heatmap-grid" style={{ gridTemplateRows: `repeat(${legacyRows}, 1fr)` }}>
              {Array.from({ length: legacyRows }).map((_, rIdx) => (
                <div key={rIdx} className="sds-heatmap-row">
                  {Array.from({ length: legacyCols }).map((_, cIdx) => {
                    const idx = rIdx * legacyCols + cIdx;
                    const val = legacyVals[idx] || 0;
                    const pct = val / 100;
                    const colorVal = `rgba(16, 185, 129, ${Math.max(0.08, pct)})`;
                    return (
                      <div 
                        key={cIdx} 
                        className="sds-heatmap-cell sds-tooltip" 
                        style={{ backgroundColor: colorVal }}
                        data-tooltip={`Session ${idx + 1}: ${val}% completion`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="sds-heatmap-legend">
              <span>Less</span>
              <span className="legend-box lb-1" />
              <span className="legend-box lb-2" />
              <span className="legend-box lb-3" />
              <span className="legend-box lb-4" />
              <span>More</span>
            </div>
          </div>
        );
      }

      // â”€â”€ Code & Technical â”€â”€
      case 'code': {
        const showLineNums = block.showLineNumbers !== false;
        const isTerminal = block.blockType === 'terminal';
        const isDiff = block.blockType === 'diff';
        
        return (
          <div key={blockId} className={`sds-code-block-container ${isTerminal ? 'is-terminal-window' : ''}`} style={localStyle}>
            <div className="sds-code-header">
              {isTerminal ? (
                <div className="sds-terminal-dots">
                  <span className="sds-dot" />
                  <span className="sds-dot" />
                  <span className="sds-dot" />
                  <span className="sds-terminal-title">{block.title || 'bash'}</span>
                </div>
              ) : (
                <>
                  <span className="sds-code-title">{block.title || 'source_code'}</span>
                  {block.language && <span className="sds-code-lang-badge">{block.language}</span>}
                </>
              )}
            </div>
            
            <div className="sds-code-scroller">
              <pre className={`sds-code-pre ${isDiff ? 'sds-code-diff' : ''}`}>
                <code className={`language-${block.language || 'txt'}`}>
                  {showLineNums && !isTerminal ? (
                    (block.code || '').split('\n').map((line, lIdx) => {
                      let lineClass = '';
                      if (isDiff) {
                        if (line.startsWith('+')) lineClass = 'diff-add';
                        else if (line.startsWith('-')) lineClass = 'diff-del';
                      }
                      return (
                        <div key={lIdx} className={`sds-code-line ${lineClass}`}>
                          <span className="sds-line-number">{lIdx + 1}</span>
                          <span className="sds-line-content">{line}</span>
                        </div>
                      );
                    })
                  ) : (
                    block.code
                  )}
                </code>
              </pre>
            </div>
          </div>
        );
      }

      case 'math-block':
        return (
          <div key={blockId} className="sds-math-equation-block" style={localStyle}>
            <div className="sds-math-block" data-math={encodeURIComponent(block.equation)} />
            {block.label && <span className="sds-equation-label">{block.label}</span>}
          </div>
        );

      // â”€â”€ Navigation & References â”€â”€
      case 'toc': {
        return (
          <div key={blockId} className="sds-toc-block-card" style={localStyle}>
            <div className="sds-toc-title">{block.title || 'Table of Contents'}</div>
            <ul className="sds-toc-list">
              {documentHeadingsList.map((head, hIdx) => {
                const headId = head.text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                return (
                  <li key={hIdx} className={`sds-toc-item lvl-${head.level}`}>
                    <a 
                      href={`#${headId}`} 
                      className="sds-toc-link"
                      onClick={(e) => {
                        e.preventDefault();
                        const element = document.getElementById(headId);
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                    >
                      {head.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }

      case 'index': {
        const rawItems = block.items || [];
        
        // Normalize items: support both pre-grouped and flat lists
        let terms = [];
        if (rawItems.length > 0) {
          if (rawItems[0].letter !== undefined) {
            // Already pre-grouped: { letter: 'A', terms: [{ word: '...', desc: '...' }] }
            terms = rawItems;
          } else {
            // Flat list: { term/word, definition/desc, category } -> group by category/letter
            const groups = {};
            rawItems.forEach(item => {
              const letter = (item.category || item.letter || (item.term || item.word || 'A').charAt(0)).toUpperCase();
              if (!groups[letter]) {
                groups[letter] = [];
              }
              groups[letter].push({
                word: item.term || item.word || '',
                desc: item.definition || item.desc || item.description || ''
              });
            });
            
            // Convert groups map to sorted array of { letter, terms }
            terms = Object.keys(groups).sort().map(l => ({
              letter: l,
              terms: groups[l]
            }));
          }
        }

        const filteredTerms = terms.filter(t => activeLetterFilter === 'ALL' || t.letter.toUpperCase() === activeLetterFilter);
        const letters = ['ALL', ...terms.map(t => t.letter.toUpperCase())];

        return (
          <div key={blockId} className="sds-index-block-card" style={localStyle}>
            <div className="sds-index-title">{block.title || 'Vocabulary Index'}</div>
            <div className="sds-index-filter-tabs">
              {letters.map((l, idx) => (
                <button 
                  key={idx}
                  className={`sds-index-filter-btn ${activeLetterFilter === l ? 'active' : ''}`}
                  onClick={() => setActiveLetterFilter(l)}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="sds-index-content">
              {filteredTerms.map((t, idx) => (
                <div key={idx} className="sds-index-letter-group">
                  <div className="sds-index-letter-badge">{t.letter}</div>
                  <dl className="sds-index-terms-list">
                    {(t.terms || []).map((term, tIdx) => (
                      <div key={tIdx} className="sds-index-term-row">
                        <dt className="sds-index-word">{term.word}</dt>
                        <dd className="sds-index-desc">{term.desc}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'breadcrumbs':
        return (
          <div key={blockId} className="sds-breadcrumbs-block" style={localStyle}>
            <div className="sds-breadcrumbs-row">
              {(block.steps || []).map((step, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="sds-breadcrumbs-sep">/</span>}
                  <span className={`sds-breadcrumb-step ${idx === block.steps.length - 1 ? 'active' : ''}`}>
                    {step.label}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        );

      case 'pagination':
        return (
          <div key={blockId} className="sds-pagination-block" style={localStyle}>
            <div className="sds-pagination-row">
              {block.prevLabel && (
                <button className="sds-pagination-btn prev-btn">
                  <span className="btn-dir">â† Previous</span>
                  <span className="btn-label">{block.prevLabel}</span>
                </button>
              )}
              {block.nextLabel && (
                <button className="sds-pagination-btn next-btn" style={{ marginLeft: 'auto' }}>
                  <span className="btn-dir">Next â†’</span>
                  <span className="btn-label">{block.nextLabel}</span>
                </button>
              )}
            </div>
          </div>
        );

      // â”€â”€ Spacing & Spans â”€â”€
      case 'divider':
        return (
          <div 
            key={blockId} 
            className={`sds-divider is-style-${block.style || 'solid'}`} 
            style={localStyle} 
          />
        );

      case 'spacer':
        return (
          <div 
            key={blockId} 
            className="sds-spacer" 
            style={{ height: block.height || '20px', ...localStyle }} 
          />
        );

      // â”€â”€ Layout & Nested Containers â”€â”€
      case 'columns': {
        const numCols = (block.cols || []).length || 1;
        return (
          <div 
            key={blockId} 
            className="sds-layout-columns"
            style={{ 
              gridTemplateColumns: `repeat(${numCols}, 1fr)`,
              ...localStyle 
            }}
          >
            {(block.cols || []).map((colBlocks, cIdx) => (
              <div key={cIdx} className="sds-layout-col">
                {colBlocks.map((colBlock, cbIdx) => renderBlock(colBlock, cbIdx, `${blockId}_col${cIdx}`))}
              </div>
            ))}
          </div>
        );
      }

      case 'card':
        return (
          <div key={blockId} className="sds-card-container" style={localStyle}>
            {block.title && <h3 className="sds-card-title">{block.title}</h3>}
            <div className="sds-card-body">
              {(block.blocks || []).map((subBlock, sbIdx) => renderBlock(subBlock, sbIdx, `${blockId}_card`))}
            </div>
          </div>
        );

      case 'accordion': {
        const defaultOpen = !!block.defaultOpen;
        return (
          <details 
            key={blockId} 
            className="sds-accordion" 
            open={defaultOpen} 
            style={localStyle}
            onToggle={(e) => {
              if (e.currentTarget.open) {
                renderMathInElement(e.currentTarget);
              }
            }}
          >
            <summary className="sds-accordion-trigger">
              <span className="sds-accordion-title">{block.title}</span>
              <span className="sds-accordion-icon">
                <svg className="sds-accordion-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </summary>
            <div className="sds-accordion-content">
              {(block.blocks || []).map((subBlock, sbIdx) => renderBlock(subBlock, sbIdx, `${blockId}_acc`))}
            </div>
          </details>
        );
      }

      case 'tabs': {
        return (
          <TabGroupContainer 
            key={blockId} 
            block={block} 
            blockId={blockId} 
            localStyle={localStyle} 
            renderBlock={renderBlock} 
          />
        );
      }

      case 'audio-player':
        if (isPromptUrl(block.url)) {
          return (
            <div key={blockId} className="sds-prompt-placeholder is-audio" style={localStyle}>
              <span className="sds-prompt-icon">ðŸŽµ</span>
              <div className="sds-prompt-details">
                <div className="sds-prompt-title">Pending Audio Upload</div>
                <div className="sds-prompt-desc">"{block.url}"</div>
              </div>
            </div>
          );
        }
        return (
          <SdsAudioPlayer 
            key={blockId} 
            title={block.title} 
            description={block.description} 
            url={block.url}
          />
        );

      case 'video-player':
        if (isPromptUrl(block.url)) {
          return (
            <div key={blockId} className="sds-prompt-placeholder is-video" style={localStyle}>
              <span className="sds-prompt-icon">ðŸŽ¥</span>
              <div className="sds-prompt-details">
                <div className="sds-prompt-title">Pending Video Upload</div>
                <div className="sds-prompt-desc">"{block.url}"</div>
              </div>
            </div>
          );
        }
        if (isAudioUrl(block.url)) {
          return (
            <SdsAudioPlayer 
              key={blockId} 
              title={block.title} 
              description={block.description || 'Audio presentation'} 
              url={block.url}
            />
          );
        }
        return (
          <SdsVideoPlayer 
            key={blockId} 
            title={block.title} 
            description={block.description} 
            url={block.url}
          />
        );

      case 'file-download':
        if (isPromptUrl(block.url)) {
          return (
            <div key={blockId} className="sds-prompt-placeholder is-document" style={localStyle}>
              <span className="sds-prompt-icon">ðŸ“„</span>
              <div className="sds-prompt-details">
                <div className="sds-prompt-title">Pending Document Upload</div>
                <div className="sds-prompt-desc">"{block.url}"</div>
              </div>
            </div>
          );
        }
        return (
          <SdsFileDownload 
            key={blockId} 
            title={block.title} 
            description={block.description} 
            url={block.url}
          />
        );

      case 'interactive-map':
        return (
          <SdsInteractiveMap 
            key={blockId} 
            title={block.title} 
          />
        );

      case 'form-field': {
        const fieldType = block.fieldType || 'text';
        const label = block.label || 'Input Field';
        const placeholder = block.placeholder || 'Type here...';
        const opts = block.options || [];
        const currentVal = formValues[blockId] || '';

        return (
          <div key={blockId} className="sds-form-field-card" style={localStyle}>
            <label className="sds-form-lbl">{label}</label>
            
            {fieldType === 'text' && (
              <input 
                type="text" 
                className="sds-form-input" 
                placeholder={placeholder}
                value={currentVal}
                onChange={(e) => handleFormValueChange(blockId, e.target.value)}
              />
            )}

            {fieldType === 'textarea' && (
              <textarea 
                className="sds-form-textarea" 
                placeholder={placeholder}
                rows={3}
                value={currentVal}
                onChange={(e) => handleFormValueChange(blockId, e.target.value)}
              />
            )}

            {fieldType === 'checkbox' && (
              <div className="sds-form-opts-col">
                {opts.map((opt, oIdx) => {
                  const isOptChecked = Array.isArray(currentVal) ? currentVal.includes(opt) : false;
                  const handleCheckChange = () => {
                    let nextVals = Array.isArray(currentVal) ? [...currentVal] : [];
                    if (isOptChecked) {
                      nextVals = nextVals.filter(v => v !== opt);
                    } else {
                      nextVals.push(opt);
                    }
                    handleFormValueChange(blockId, nextVals);
                  };
                  return (
                    <label key={oIdx} className="sds-form-opt-row">
                      <input 
                        type="checkbox" 
                        checked={isOptChecked} 
                        onChange={handleCheckChange}
                        className="sds-form-checkbox-control"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {fieldType === 'radio' && (
              <div className="sds-form-opts-col">
                {opts.map((opt, oIdx) => (
                  <label key={oIdx} className="sds-form-opt-row">
                    <input 
                      type="radio" 
                      name={`radio-${blockId}`}
                      checked={currentVal === opt} 
                      onChange={() => handleFormValueChange(blockId, opt)}
                      className="sds-form-radio-control"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'quiz':
        return (
          <div key={blockId} className="sds-widget-block sds-quiz-widget">
            {renderQuiz ? (
              renderQuiz(
                block.data,
                () => handleWidgetComplete(blockId),
                () => {},
                (score, max) => handleWidgetScore(blockId, score, max),
                () => {},
                () => {},
                block.maxXp || 20,
                onLog
              )
            ) : (
              <div className="sds-widget-error">Quiz Renderer Unavailable</div>
            )}
          </div>
        );

      case 'matching':
        return (
          <div key={blockId} className="sds-widget-block sds-matching-widget">
            {renderMatching ? (
              renderMatching(
                block.data,
                () => handleWidgetComplete(blockId),
                () => {},
                (score, max) => handleWidgetScore(blockId, score, max),
                () => {},
                () => {},
                block.maxXp || 20,
                onLog
              )
            ) : (
              <div className="sds-widget-error">Matching Renderer Unavailable</div>
            )}
          </div>
        );

      // â”€â”€ SDS v3: New Block Types â”€â”€

      case 'title-block': {
        const badges = block.badges || [];
        const versionBadge = block.version ? `v${block.version}` : null;
        const confidential = block.confidential;
        return (
          <div key={blockId} className="sds-title-block" style={localStyle}>
            {(badges.length > 0 || versionBadge || confidential) && (
              <div className="sds-title-badge-row">
                {versionBadge && <span className="sds-title-badge sds-version-badge">{versionBadge}</span>}
                {confidential && <span className="sds-title-badge sds-confidential-badge">{confidential}</span>}
                {badges.map((b, i) => <span key={i} className="sds-title-badge">{b}</span>)}
              </div>
            )}
            <div className="sds-title-block-main">{block.title}</div>
            {block.subtitle && <div className="sds-title-block-sub">{block.subtitle}</div>}
            {(block.author || block.date || block.course) && (
              <div className="sds-title-block-meta">
                {block.author && <span className="sds-meta-item"><strong>Author:</strong> {block.author}</span>}
                {block.date && <span className="sds-meta-item"><strong>Date:</strong> {block.date}</span>}
                {block.course && <span className="sds-meta-item"><strong>Course:</strong> {block.course}</span>}
              </div>
            )}
            {block.description && (
              <div className="sds-title-block-desc">
                <RichTextRenderer text={block.description} />
              </div>
            )}
            <div className="sds-title-block-divider" />
          </div>
        );
      }

      case 'diff': {
        const diffLines = block.lines || [];
        return (
          <div key={blockId} className="sds-diff-block" style={localStyle}>
            {block.filename && (
              <div className="sds-diff-header">
                ðŸ“„ {block.filename}
                {block.language && <span style={{ marginLeft: 8, opacity: 0.6, fontWeight: 400 }}>{block.language}</span>}
              </div>
            )}
            <pre className="sds-diff-content">
              {diffLines.map((line, idx) => {
                const char = line.charAt(0);
                const isAdd = char === '+';
                const isRemove = char === '-';
                const lineClass = isAdd ? 'sds-diff-line sds-diff-line-add' : isRemove ? 'sds-diff-line sds-diff-line-remove' : 'sds-diff-line sds-diff-line-normal';
                return (
                  <div key={idx} className={lineClass}>
                    <span className="sds-diff-line-num">{idx + 1}</span>
                    <span className="sds-diff-line-char">{isAdd ? '+' : isRemove ? '-' : ' '}</span>
                    <span className="sds-diff-line-text">{isAdd || isRemove ? line.slice(1) : line}</span>
                  </div>
                );
              })}
            </pre>
          </div>
        );
      }

      case 'stepper': {
        const steps = block.steps || [];
        const currentStep = stepperStates[blockId] ?? 0;
        const step = steps[currentStep] || {};
        return (
          <div key={blockId} className="sds-stepper-container" style={localStyle}>
            <div className="sds-stepper-progress-bar">
              {steps.map((s, idx) => (
                <React.Fragment key={idx}>
                  <button
                    className={`sds-stepper-node ${idx < currentStep ? 'is-done' : ''} ${idx === currentStep ? 'is-active' : ''}`}
                    onClick={() => setStepperStates(prev => ({ ...prev, [blockId]: idx }))}
                  >
                    <div className="sds-stepper-node-num">
                      {idx < currentStep ? (
                        <svg className="sds-stepper-node-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : idx === currentStep ? (
                        <>
                          <span className="sds-stepper-pulse" />
                          {idx + 1}
                        </>
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <div className="sds-stepper-node-title">{s.title}</div>
                  </button>
                  {idx < steps.length - 1 && (
                    <div className={`sds-stepper-line ${idx < currentStep ? 'is-done' : ''}`} />
                  )}
                </React.Fragment>
              ))}
            </div>
            <div className="sds-stepper-content-card">
              <div className="sds-stepper-step-title">{step.title}</div>
              {step.content && (
                <div className="sds-stepper-step-body">
                  <RichTextRenderer text={step.content} />
                </div>
              )}
              <div className="sds-stepper-controls">
                <button
                  className="sds-btn"
                  disabled={currentStep === 0}
                  onClick={() => setStepperStates(prev => ({ ...prev, [blockId]: Math.max(0, currentStep - 1) }))}
                >
                  <svg className="sds-btn-arrow-left" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                  Back
                </button>
                <button
                  className={`sds-btn ${currentStep < steps.length - 1 ? 'sds-btn-primary' : ''}`}
                  disabled={currentStep >= steps.length - 1}
                  onClick={() => setStepperStates(prev => ({ ...prev, [blockId]: Math.min(steps.length - 1, currentStep + 1) }))}
                >
                  {currentStep < steps.length - 1 ? (
                    <>
                      Next
                      <svg className="sds-btn-arrow-right" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 6 }}>
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  ) : (
                    <>
                      Complete
                      <svg className="sds-btn-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 6 }}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      }

      case 'toggle': {
        const isOpen = toggleStates[blockId] ?? !!block.defaultOpen;
        return (
          <SdsToggleBlock
            key={blockId}
            block={block}
            blockId={blockId}
            isOpen={isOpen}
            onToggle={() => setToggleStates(prev => ({ ...prev, [blockId]: !isOpen }))}
            renderBlock={renderBlock}
            localStyle={localStyle}
          />
        );
      }

      case 'figure': {
        const figNum = block.number ?? '';
        return (
          <div key={blockId} className="sds-figure-container" style={localStyle}>
            {block.url ? (
              <div className="sds-figure-media">
                <img src={block.url} alt={block.caption || `Figure ${figNum}`} />
              </div>
            ) : (
              <div className="sds-figure-placeholder">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--text-muted, #7A766E)', flexShrink: 0 }}>
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span className="sds-figure-placeholder-text">
                  {block.alt || `Figure${figNum ? ` ${figNum}` : ''}`}
                </span>
              </div>
            )}
            {block.caption && (
              <div className="sds-figure-caption">
                {figNum && <strong>Figure {figNum}:</strong>} {block.caption}
              </div>
            )}
          </div>
        );
      }

      case 'progress-bar': {
        const bars = block.items || (block.label ? [{ label: block.label, value: block.value, color: block.color }] : []);
        return (
          <div key={blockId} className="sds-progress-bar-container" style={localStyle}>
            {block.title && <div className="sds-progress-bar-section-title">{block.title}</div>}
            {bars.map((bar, idx) => {
              const pct = Math.min(100, Math.max(0, bar.value || 0));
              const fillColor = bar.color || 'var(--sds-accent, #1D4ED8)';
              return (
                <div key={idx} style={{ marginBottom: idx < bars.length - 1 ? 12 : 0 }}>
                  <div className="sds-progress-bar-labels">
                    <span>{bar.label}</span>
                    <span style={{ color: fillColor }}>{pct}%</span>
                  </div>
                  <div className="sds-progress-bar-track">
                    <div className="sds-progress-bar-fill" style={{ width: `${pct}%`, backgroundColor: fillColor }} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      // â”€â”€ SDS v3: New Block Types â”€â”€

      case 'callout-banner': {
        const bannerDefaults = {
          info: { color: '#3B82F6', icon: 'â„¹ï¸' },
          success: { color: '#10B981', icon: 'âœ…' },
          warning: { color: '#F59E0B', icon: 'âš ï¸' },
          promo: { color: '#8B5CF6', icon: 'ðŸŽ‰' },
          urgent: { color: '#DC2626', icon: 'ðŸš¨' }
        };

        const bannerType = (block.bannerType || 'info').toLowerCase();
        const fallback = bannerDefaults[bannerType] || bannerDefaults.info;

        const accentColor = block.color || fallback.color;
        const icon = block.icon || fallback.icon;

        const combinedStyle = {
          '--banner-accent': accentColor,
          ...localStyle
        };

        return (
          <div key={blockId} className="sds-callout-banner" style={combinedStyle}>
            <div className="sds-banner-inner">
              <span className="sds-banner-icon">{icon}</span>
              <div className="sds-banner-body">
                {block.title && <span className="sds-banner-title">{block.title}</span>}
                {block.text && <span className="sds-banner-text">{block.text}</span>}
              </div>
              {block.cta && (
                <a href={block.ctaUrl || '#'} className="sds-banner-cta">{block.cta}</a>
              )}
            </div>
          </div>
        );
      }

      case 'quote-block':
        return (
          <div key={blockId} className="sds-quote-block" style={localStyle}>
            <svg className="sds-quote-svg" width="36" height="36" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
            </svg>
            <blockquote className="sds-quote-text">
              <RichTextRenderer text={block.text || ''} />
            </blockquote>
            {(block.attribution || block.source) && (
              <div className="sds-quote-attribution">
                {block.attribution && <span className="sds-quote-author">{block.attribution}</span>}
                {block.source && <span className="sds-quote-source">{block.source}</span>}
              </div>
            )}
          </div>
        );

      case 'key-points': {
        const points = block.points || block.items || [];
        return (
          <div key={blockId} className="sds-key-points-block" style={localStyle}>
            <div className="sds-key-points-header">
              <span className="sds-key-points-icon">ðŸ”‘</span>
              <span className="sds-key-points-title">{block.title || 'Key Takeaways'}</span>
            </div>
            <ol className="sds-key-points-list">
              {points.map((pt, idx) => (
                <li key={idx} className="sds-key-point-item">
                  <span className="sds-key-point-num">{idx + 1}</span>
                  <RichTextRenderer text={typeof pt === 'string' ? pt : pt.text || ''} className="inline-renderer" />
                </li>
              ))}
            </ol>
          </div>
        );
      }

      case 'image-grid': {
        const gridImages = block.images || [];
        const gridCols = block.columns || 2;
        return (
          <div key={blockId} className="sds-image-grid-block" style={{ ...localStyle, gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}>
            {gridImages.map((img, idx) => (
              <div key={idx} className="sds-image-grid-item">
                {img.url ? (
                  <img src={img.url} alt={img.caption || img.alt || `Image ${idx + 1}`} className="sds-image-grid-img" />
                ) : (
                  <div className="sds-image-grid-placeholder">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--text-muted, #7A766E)' }}>
                      <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                )}
                {img.caption && <div className="sds-image-grid-caption">{img.caption}</div>}
              </div>
            ))}
          </div>
        );
      }

      case 'metric-row': {
        const metrics = block.metrics || [];
        return (
          <div key={blockId} className="sds-metric-row-block" style={localStyle}>
            {metrics.map((m, idx) => (
              <div key={idx} className="sds-metric-item" style={{ borderTopColor: m.color || 'var(--sds-accent, #3B82F6)' }}>
                <div className="sds-metric-value" style={{ color: m.color || 'var(--sds-accent, #3B82F6)' }}>
                  {m.value}
                  {m.unit && <span className="sds-metric-unit">{m.unit}</span>}
                </div>
                <div className="sds-metric-label">{m.label}</div>
                {m.change && (
                  <div className={`sds-metric-change ${m.positive ? 'is-positive' : 'is-negative'}`}>
                    {m.positive ? 'â†‘' : 'â†“'} {m.change}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      }

      case 'alert': {
        const alertType = (block.alertType || 'info').toLowerCase();
        return (
          <AlertBlock key={blockId} alertType={alertType} block={block} localStyle={localStyle} />
        );
      }

      case 'steps-list': {
        const stepItems = block.steps || block.items || [];
        return (
          <div key={blockId} className="sds-steps-list-block" style={localStyle}>
            {block.title && <div className="sds-steps-list-title">{block.title}</div>}
            <ol className="sds-steps-list-ol">
              {stepItems.map((step, idx) => {
                const stepTitle = typeof step === 'string' ? step : step.title || step.text || '';
                const stepDesc = typeof step === 'object' ? step.description || step.content || '' : '';
                return (
                  <li key={idx} className="sds-steps-list-item">
                    <div className="sds-steps-list-marker">
                      <span className="sds-steps-list-num">{idx + 1}</span>
                      {idx < stepItems.length - 1 && <div className="sds-steps-list-connector" />}
                    </div>
                    <div className="sds-steps-list-body">
                      <div className="sds-steps-list-step-title">{stepTitle}</div>
                      {stepDesc && <RichTextRenderer text={stepDesc} className="sds-steps-list-desc" />}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      }

      case 'tag-cloud': {
        const tags = block.tags || block.items || [];
        return (
          <div key={blockId} className="sds-tag-cloud-block" style={localStyle}>
            {block.title && <div className="sds-tag-cloud-title">{block.title}</div>}
            <div className="sds-tag-cloud-list">
              {tags.map((tag, idx) => {
                const tagLabel = typeof tag === 'string' ? tag : tag.label || tag.text || '';
                const tagColor = typeof tag === 'object' ? tag.color : null;
                return (
                  <span
                    key={idx}
                    className="sds-tag-chip"
                    style={tagColor ? { borderColor: tagColor, color: tagColor } : {}}
                  >
                    {tagLabel}
                  </span>
                );
              })}
            </div>
          </div>
        );
      }

      case 'reading-progress': {
        const wordCount = block.wordCount || 0;
        const readTime = block.readTime || Math.ceil(wordCount / 200) || 0;
        const difficulty = block.difficulty || '';
        const topics = block.topics || [];
        return (
          <div key={blockId} className="sds-reading-progress-block" style={localStyle}>
            <div className="sds-reading-meta-row">
              {readTime > 0 && (
                <div className="sds-reading-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  <span>{readTime} min read</span>
                </div>
              )}
              {wordCount > 0 && (
                <div className="sds-reading-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="15" y2="18"/></svg>
                  <span>{wordCount.toLocaleString()} words</span>
                </div>
              )}
              {difficulty && (
                <div className="sds-reading-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span>{difficulty}</span>
                </div>
              )}
            </div>
            {topics.length > 0 && (
              <div className="sds-reading-topics">
                {topics.map((t, i) => <span key={i} className="sds-reading-topic-chip">{t}</span>)}
              </div>
            )}
          </div>
        );
      }

      case 'section-intro': {
        const sectionNum = block.number || block.num || '';
        return (
          <div key={blockId} className="sds-section-intro-block" style={localStyle}>
            {sectionNum && <div className="sds-section-intro-number">{sectionNum}</div>}
            <div className="sds-section-intro-content">
              {block.label && <div className="sds-section-intro-label">{block.label}</div>}
              <h2 className="sds-section-intro-title">{block.title || ''}</h2>
              {block.description && (
                <div className="sds-section-intro-desc">
                  <RichTextRenderer text={block.description} />
                </div>
              )}
            </div>
            <div className="sds-section-intro-line" />
          </div>
        );
      }

      case 'graph':
        return (
          <SdsGraphBlock
            key={blockId}
            block={block}
          />
        );

      default:
        return (
          <div key={blockId} className="sds-unknown-block">
            Unknown Block Type: {block.type}
          </div>
        );
    }
  };

  return (
    <div ref={docContainerRef} className="sds-document-container" style={styleVariables}>
      {/* Background Watermark Layer */}
      {watermarkText && (
        <div className="sds-watermark-overlay">
          {watermarkText}
        </div>
      )}

      {/* Repeating Top Header Furniture */}
      <div className="sds-furniture-header">
        <span className="sds-furniture-badge">STUDY REFERENCE MATERIAL</span>
        <span className="sds-furniture-ver">SDS v3 (PRO)</span>
      </div>

      {/* Document Header Card */}
      <div className="sds-header-card">
        <h1 className="sds-doc-title">{title || 'Untitled Study Guide'}</h1>
        {description && <p className="sds-doc-desc">{description}</p>}
      </div>

      {/* Document Blocks List */}
      <div className="sds-blocks-list">
        {resolvedBlocks.map((block, index) => renderBlock(block, index))}
      </div>

      {/* Interactive Form Submit Deck */}
      {hasFormFields && (
        <div className="sds-form-submit-anchored-deck">
          {formSubmitted ? (
            <div className="sds-form-submit-success-banner animate-slide-down">
              <span className="success-icon">âœ“</span>
              <div>
                <strong>Form Answers Submitted Successfully!</strong>
                <div style={{ fontSize: '11px', marginTop: '2px', opacity: 0.85 }}>Your learning session progress has been logged in telemetry.</div>
              </div>
              <button 
                className="sds-form-reset-btn"
                onClick={() => { setFormValues({}); setFormSubmitted(false); }}
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="sds-form-submit-panel">
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Please fill in the fields above to complete the study module.
              </span>
              <button 
                className="sds-form-submit-action-btn"
                onClick={() => setFormSubmitted(true)}
              >
                Submit Answers
              </button>
            </div>
          )}
        </div>
      )}

      {/* Repeating Bottom Footer Furniture */}
      <div className="sds-furniture-footer">
        <span>Â© Strata Learning Platform. All rights reserved.</span>
        <span>Page 1 of 1</span>
      </div>
    </div>
  );
}

/**
 * TabGroupContainer manages local active tab index and children blocks rendering.
 */
function TabGroupContainer({ block, blockId, localStyle, renderBlock }) {
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const items = block.items || [];
  const activeTab = items[activeTabIdx] || {};
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      renderMathInElement(containerRef.current);
    }
  });

  return (
    <div ref={containerRef} className="sds-tabs-container" style={localStyle}>
      <div className="sds-tabs-list-row">
        {items.map((tab, idx) => (
          <button
            key={idx}
            className={`sds-tab-trigger-btn ${activeTabIdx === idx ? 'is-active-tab' : ''}`}
            onClick={() => setActiveTabIdx(idx)}
          >
            {tab.title}
          </button>
        ))}
      </div>
      <div className="sds-tabs-content-pane">
        {(activeTab.blocks || []).map((subBlock, sbIdx) => 
          renderBlock(subBlock, sbIdx, `${blockId}_tab${activeTabIdx}`)
        )}
      </div>
    </div>
  );
}
