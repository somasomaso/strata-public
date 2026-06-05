import { useState } from 'react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';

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

export default function DesignSystem() {
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  return (
    <div className="screen active design-system-page-screen">
      {/* Ambient Glow Blobs */}
      <div className="page-glow-blob page-blob-1"></div>
      <div className="page-glow-blob page-blob-2"></div>
      <div className="page-glow-blob page-blob-3"></div>

      <div className="ds-content">
        <div className="ds-title">Design System</div>
        <p className="ds-sub">The visual language behind Strata. Structured, editorial, purposeful.</p>

        {/* Colors */}
        <div className="ds-section">
          <div className="ds-section-title">Color Palette</div>
          <div className="swatch-grid">
            <Swatch color="#F1EFE9" name="Background" variable="--bg" border />
            <Swatch color="#FFFFFF" name="White" variable="--white" border />
            <Swatch color="#141210" name="Text" variable="--text" />
            <Swatch color="#7A766E" name="Muted" variable="--text-muted" />
            <Swatch color="#1D4ED8" name="Accent" variable="--accent" />
          </div>
          <div className="swatch-grid">
            <Swatch color="#FAFAF7" name="Surface" variable="--surface" border />
            <Swatch color="#D9D5CE" name="Border" variable="--border" border />
            <Swatch color="#B5B0A7" name="Border Strong" variable="--border-strong" />
            <Swatch color="#EEF2FF" name="Accent Light" variable="--accent-light" />
            <Swatch color="#059669" name="Success" variable="--success" />
          </div>
          <div className="swatch-grid" style={{marginTop: '1px'}}>
            <Swatch color="#D97706" name="Warning" variable="--warning" />
            <Swatch color="#DC2626" name="Error" variable="--error" />
            <Swatch color="#ABA79F" name="Text Light" variable="--text-light" />
            <Swatch color="#7A766E" name="Text Muted" variable="--text-muted" />
            <Swatch color="#1E40AF" name="Accent Text" variable="--accent-text" />
          </div>
        </div>

        {/* Typography */}
        <div className="ds-section">
          <div className="ds-section-title">Type Scale — two typefaces only</div>
          <TypeRow label="Display" sample="Learn anything." spec="Fraunces 600 · 48px · −1.5px tracking" style={{fontFamily: 'var(--font-display)', fontSize: '48px', fontWeight: 600, letterSpacing: '-1.5px', lineHeight: 1}} />
          <TypeRow label="Heading 1" sample="Course title goes here" spec="Fraunces 600 · 32px" style={{fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 600, letterSpacing: '-0.8px'}} />
          <TypeRow label="Heading 2" sample="Section heading" spec="Fraunces 600 · 22px" style={{fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, letterSpacing: '-0.5px'}} />
          <TypeRow label="Body Large" sample="Strata connects curious learners with expert creators. Structured courses, clear paths, real knowledge." spec="Mulish 300 · 16px" style={{fontSize: '16px', fontWeight: 300, color: 'var(--text-muted)'}} />
          <TypeRow label="Body" sample="Standard body text for descriptions, labels, and general UI content throughout the platform." spec="Mulish 400 · 14px" style={{fontSize: '14px'}} />
          <TypeRow label="Body Small" sample="324 students enrolled · 6 modules · ~18 hours · Intermediate" spec="Mulish 400 · 12px" style={{fontSize: '12px', color: 'var(--text-muted)'}} />
          <TypeRow label="Label / Tag" sample="Machine Learning · Trending this week" spec="Mulish 700 · 10px · +1.2px tracked" style={{fontSize: '10px', fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: 'var(--text-light)'}} />
        </div>

        {/* Buttons & Badges */}
        <div className="ds-section">
          <div className="ds-section-title">Components</div>

          <div className="comp-section">
            <div className="comp-label">Buttons — three variants, three sizes</div>
            <div className="comp-row">
              <Button variant="primary" size="lg">Enroll now →</Button>
              <Button variant="primary">Get started</Button>
              <Button variant="primary" size="sm">Enroll</Button>
              <Button variant="outline">View course</Button>
              <Button variant="ghost">Learn more</Button>
            </div>
          </div>

          <div className="comp-section">
            <div className="comp-label">Badges</div>
            <div className="comp-row">
              <Badge variant="blue">Machine Learning</Badge>
              <Badge variant="green">Published</Badge>
              <Badge variant="orange">Draft</Badge>
              <Badge variant="red">Archived</Badge>
              <Badge variant="default">Intermediate</Badge>
              <Badge variant="default">42 chapters</Badge>
            </div>
          </div>

          <div className="comp-section">
            <div className="comp-label">Design Principles</div>
            <div className="principle-grid">
              <Principle title="Modern Soft Geometry" desc="Every element uses rounded corners (4px, 8px, 12px) configured via design tokens. Soft structured geometry balances density with premium modern visuals." />
              <Principle title="Borders over shadows" desc="Groups and containers are defined by 1px hairlines, never drop shadows. Clean, predictable, scalable to any background." />
              <Principle title="Accent used sparingly" desc="Blue appears on CTAs, active states, and key data only. The eye is drawn to exactly what matters." />
              <Principle title="Type does the work" desc="Hierarchy is achieved through size, weight, and tracking — not color. Two typefaces; no more, no less." />
              <Principle title="Warm, not cold" desc="The background is a warm linen tone, not pure white or grey. It reads as paper — appropriate for a learning context." />
              <Principle title="Dense but breathable" desc="Information density is high where needed (tables, curricula) but always balanced with deliberate vertical rhythm and spacing." />
            </div>
          </div>
        </div>

        {/* Interactive Chapters Section */}
        <div className="ds-section">
          <div className="ds-section-title">Interactive Chapters</div>
          <div className="comp-section">
            <div className="comp-label">Creating Interactive Modules & Exercises</div>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px', maxWidth: '680px', lineHeight: '1.5' }}>
              Strata supports custom, self-contained HTML modules uploaded by course creators. These modules can showcase custom interactive playgrounds, sandbox coding editors, or advanced dynamic quizzes, and communicate back and forth with the host application via a standard communication protocol.
            </p>
            <div className="comp-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Button variant="primary" onClick={() => setShowGuideModal(true)}>
                📖 View Module Creator Guide & AI Prompt
              </Button>
              <a 
                href="/strata-design-guide.html" 
                download="strata-design-guide.html"
                className="btn btn-outline"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                📥 Download HTML Design Guide
              </a>
            </div>
          </div>
        </div>
      </div>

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
                  📥 Recommended: Upload HTML Design Guide to AI Agents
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
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>🎨 1. Visual & Interactive Design Principles</h4>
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
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>🔌 2. Iframe Parent Communication Protocol</h4>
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
                  <h4 style={{ margin: 0, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--accent)', fontWeight: 700 }}>🤖 3. Copyable AI Agent Prompt</h4>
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
                    {promptCopied ? '✓ Copied!' : '📋 Copy Prompt'}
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

function Swatch({ color, name, variable, border }) {
  return (
    <div className="swatch">
      <div className="swatch-block" style={{background: color, border: border ? '1px solid var(--border)' : 'none'}}></div>
      <div className="swatch-name">{name}</div>
      <div className="swatch-value">{variable} · {color}</div>
    </div>
  );
}

function TypeRow({ label, sample, spec, style }) {
  return (
    <div className="type-row">
      <span className="tr-label">{label}</span>
      <span className="tr-sample" style={style}>{sample}</span>
      <span className="tr-spec">{spec}</span>
    </div>
  );
}

function Principle({ title, desc }) {
  return (
    <div className="principle">
      <div className="principle-title">{title}</div>
      <div className="principle-desc">{desc}</div>
    </div>
  );
}
