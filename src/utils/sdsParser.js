import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';

// Create a local instance of Marked
const markedInstance = new Marked();

/**
 * Simple syntax highlighting tokenizer for code blocks.
 * Safely parses and wraps comments, strings, keywords, and numbers in span elements.
 */
function highlightCode(code) {
  if (!code) return '';
  // Escape HTML entities to prevent injection
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  // Lightweight tokenizer for comments, strings, keywords, and numbers
  const tokenRegex = /(\/\/.*|\/\*[\s\S]*?\*\/|#.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:def|return|class|if|else|elif|for|while|import|from|const|let|var|function|async|await|try|catch|true|false|null|in|and|or|not|is|lambda)\b)|(\b\d+(?:\.\d+)?\b)/g;

  return escaped.replace(tokenRegex, (match, comment, string, keyword, number) => {
    if (comment) {
      return `<span class="cm">${comment}</span>`;
    }
    if (string) {
      return `<span class="str">${string}</span>`;
    }
    if (keyword) {
      return `<span class="kw">${keyword}</span>`;
    }
    if (number) {
      return `<span class="num">${number}</span>`;
    }
    return match;
  });
}

// Configure custom marked renderer to handle blockquote callouts and code syntax highlighting
markedInstance.use({
  renderer: {
    blockquote(token) {
      const quote = this.parser.parse(token.tokens);
      // Look for [!TYPE] callouts in the blockquote HTML
      const match = quote.match(/^<p>\s*\[!(NOTE|WARNING|TIP|IMPORTANT|CAUTION)\]\s*(?:<br\s*\/?>)?/i);
      
      if (match) {
        const type = match[1].toUpperCase();
        const labelMap = {
          NOTE: 'Key insight',
          TIP: 'Tip',
          WARNING: 'Warning',
          CAUTION: 'Caution',
          IMPORTANT: 'Important'
        };
        const typeLabel = labelMap[type] || 'Key insight';
        
        // Remove the callout marker and prepend inline bold label to the first paragraph
        let cleanContent = quote.replace(/^<p>\s*\[!(NOTE|WARNING|TIP|IMPORTANT|CAUTION)\]\s*(?:<br\s*\/?>)?/i, `<p><strong>${typeLabel}:</strong> `);
        
        // Return a streamlined editorial callout container (no header bars, no icons)
        return `
          <div class="sds-callout sds-callout-${type.toLowerCase()}" data-callout-type="${type}">
            <div class="sds-callout-content">${cleanContent}</div>
          </div>
        `;
      }
      return `<blockquote>${quote}</blockquote>`;
    },
    code(token) {
      const code = token.text;
      const lang = token.lang || '';
      const highlighted = highlightCode(code);
      return `<pre><code class="language-${lang}">${highlighted}</code></pre>`;
    }
  }
});

/**
 * Smart pre-processor to automatically wrap mathematical expressions and LaTeX commands
 * inside math tags ($ or $$), ensuring they render beautifully via KaTeX.
 */
export function autoWrapMath(text) {
  if (!text || typeof text !== 'string') return text;

  // If text already has math blocks, inline math, or code blocks, do not auto-wrap
  if (text.includes('$') || text.includes('`')) {
    return text;
  }

  // 1. Check if the entire text is a mathematical equation (like f(z) = max(0, z) or a = ...)
  const isEntireFormula = /^[a-zA-Z]\([a-zA-Z0-9_+-]\)\s*=/i.test(text.trim()) || 
                          /^[a-zA-Z]\s*=\s*/i.test(text.trim());
  if (isEntireFormula) {
    let math = text.trim();
    // Replace standard math functions with proper LaTeX equivalents for high-end rendering
    math = math.replace(/\bmax\b/g, '\\max');
    math = math.replace(/\bsin\b/g, '\\sin');
    math = math.replace(/\bcos\b/g, '\\cos');
    math = math.replace(/\btanh\b/g, '\\tanh');
    return `$${math}$`;
  }

  // 2. Scan normal sentences for LaTeX backslash commands (e.g. \sigma, \approx, \dots)
  // We require the command to have at least 2 letters (\\w{2,}) to exclude single-character escapes.
  let processed = text;
  const mathExprRegex = /([a-zA-Z0-9_+\-*/()=<>,\s{}[\]]*\\[a-zA-Z]{2,}[a-zA-Z0-9_+\-*/()=<>,\s{}[\]]*)/g;

  processed = processed.replace(mathExprRegex, (match) => {
    if (!match.trim() || match.includes('$')) return match;

    const trimmed = match.trim();
    const leadingSpace = match.match(/^\s*/)[0];
    const trailingSpace = match.match(/\s*$/)[0];

    return `${leadingSpace}$${trimmed}$${trailingSpace}`;
  });

  // 3. Scan normal sentences for inline function equation patterns (e.g. f(z) = max(0, z))
  const inlineEqRegex = /(\b[a-zA-Z]\([a-zA-Z0-9]\)\s*=\s*[a-zA-Z0-9_+\-*/(),\s^]+)/g;
  
  processed = processed.replace(inlineEqRegex, (match) => {
    if (!match.trim() || match.includes('$')) return match;

    let math = match.trim();
    math = math.replace(/\bmax\b/g, '\\max');
    math = math.replace(/\bsin\b/g, '\\sin');
    math = math.replace(/\bcos\b/g, '\\cos');
    math = math.replace(/\btanh\b/g, '\\tanh');

    const leadingSpace = match.match(/^\s*/)[0];
    const trailingSpace = match.match(/\s*$/)[0];

    return `${leadingSpace}$${math}$${trailingSpace}`;
  });

  return processed;
}

function getInlineIcon(name) {
  const icons = {
    book: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`,
    star: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    lightbulb: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A5 5 0 0 0 8 8c0 1 .3 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5h4z"></path><line x1="9" y1="18" x2="15" y2="18"></line><line x1="10" y1="21" x2="14" y2="21"></line></svg>`,
    code: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>`,
    warning: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    globe: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
    database: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path></svg>`,
    terminal: `<svg class="sds-inline-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: text-bottom; display: inline-block; margin-right: 4px;"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>`
  };
  return icons[name.toLowerCase()] || `<span class="sds-fallback-icon">[${name}]</span>`;
}

function generateSparkline(valuesStr, color = '#3B82F6') {
  const vals = valuesStr.split(',').map(Number).filter(v => !isNaN(v));
  if (vals.length < 2) return '';
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = (max - min) || 1;
  const width = 60;
  const height = 18;
  const spacing = width / (vals.length - 1);
  const points = vals.map((v, idx) => {
    const x = idx * spacing;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return `<svg class="sds-inline-sparkline" width="${width}" height="${height}" style="vertical-align: middle; display: inline-block; margin: 0 4px;"><polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>`;
}

/**
 * Pre-processes and compiles markdown with KaTeX math placeholders, custom highlighting,
 * and text color/size overrides.
 */
export function compileSdsMarkdown(markdownText) {
  if (!markdownText || typeof markdownText !== 'string') return '';

  const preProcessedText = autoWrapMath(markdownText);

  const mathBlocks = [];
  const mathInlines = [];

  // 1. Extract block math $$ ... $$ to avoid marked formatting issues inside LaTeX
  let processed = preProcessedText.replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, (match, math) => {
    mathBlocks.push(math.trim());
    return `%%MATH_BLOCK_${mathBlocks.length - 1}%%`;
  });

  // 2. Extract inline math $ ... $
  processed = processed.replace(/\$\s*([^$\n]+?)\s*\$/g, (match, math) => {
    mathInlines.push(math.trim());
    return `%%MATH_INLINE_${mathInlines.length - 1}%%`;
  });

  // 3. Parse custom highlighting: ==text== -> <mark class="sds-highlight">text</mark>
  processed = processed.replace(/==([\s\S]+?)==/g, '<mark class="sds-highlight">$1</mark>');

  // 3b. Parse custom highlight with color: [highlight:color](text)
  processed = processed.replace(/\[highlight:([^\]\s]+)\]\((.*?)\)/g, '<mark class="sds-highlight" style="background-color: $1">$2</mark>');

  // 4. Parse text color tags: [color:value](text) -> <span style="color: value">text</span>
  processed = processed.replace(/\[color:([^\]\s]+)\]\((.*?)\)/g, '<span class="sds-color" style="color: $1">$2</span>');

  // 5. Parse text size tags: [size:value](text) -> <span class="sds-size sds-size-$1">text</span>
  processed = processed.replace(/\[size:([^\]\s]+)\]\((.*?)\)/g, '<span class="sds-size sds-size-$1">$2</span>');

  // 5b. Parse underlines: [u](text) or __text__ -> <span class="sds-underline" style="text-decoration: underline;">text</span>
  processed = processed.replace(/\[u\]\((.*?)\)/g, '<span class="sds-underline" style="text-decoration: underline;">$1</span>');
  processed = processed.replace(/__([\s\S]+?)__/g, '<span class="sds-underline" style="text-decoration: underline;">$1</span>');

  // 5c. Parse strikethrough: ~~text~~ -> <span class="sds-strikethrough" style="text-decoration: line-through;">text</span>
  processed = processed.replace(/~~([\s\S]+?)~~/g, '<span class="sds-strikethrough" style="text-decoration: line-through;">$1</span>');

  // 5d. Parse superscript: ^text^ or [sup](text)
  processed = processed.replace(/\[sup\]\((.*?)\)/g, '<sup class="sds-sup">$1</sup>');
  processed = processed.replace(/\^([^^\n\s]+?)\^/g, '<sup class="sds-sup">$1</sup>');

  // 5e. Parse subscript: ~text~ or [sub](text)
  processed = processed.replace(/\[sub\]\((.*?)\)/g, '<sub class="sds-sub">$1</sub>');
  processed = processed.replace(/~([^~\n\s]+?)~/g, '<sub class="sds-sub">$1</sub>');

  // 5f. Parse small caps: [sc](text)
  processed = processed.replace(/\[sc\]\((.*?)\)/g, '<span class="sds-small-caps" style="font-variant: small-caps;">$1</span>');

  // 5g. Parse tooltips: [tooltip:explanation](text)
  processed = processed.replace(/\[tooltip:([^\]]+)\]\((.*?)\)/g, '<span class="sds-tooltip" data-tooltip="$1">$2</span>');

  // 5h. Parse inline icons: [icon:name]
  processed = processed.replace(/\[icon:([^\]\s]+)\]/g, (match, iconName) => getInlineIcon(iconName));

  // 5i. Parse inline sparklines: [sparkline:values](color)
  processed = processed.replace(/\[sparkline:([0-9.,-]+)\]\((.*?)\)/g, (match, vals, col) => generateSparkline(vals, col));

  // 5j. Parse inline margin annotations: [annotation:note](text)
  processed = processed.replace(/\[annotation:([^\]]+)\]\((.*?)\)/g, '<span class="sds-annotation-wrapper"><span class="sds-annotation-trigger">$2</span><span class="sds-annotation-card"><span class="sds-annotation-card-arrow"></span>$1</span></span>');

  // 6. Compile Markdown to HTML via marked
  let html = markedInstance.parse(processed);

  // 7. Sanitize HTML output with DOMPurify, allowing our custom sds tags, attributes, and styles
  // We sanitize BEFORE swapping placeholders to prevent DOMPurify from pruning empty math divs/spans.
  const cleanHtml = DOMPurify.sanitize(html, {
    ADD_TAGS: ['mark', 'sup', 'sub', 'span', 'svg', 'polyline', 'circle', 'rect', 'path', 'line', 'iframe'],
    ADD_ATTR: ['class', 'style', 'data-math', 'data-callout-type', 'data-tooltip', 'viewBox', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'd', 'rx', 'src', 'frameborder', 'allow', 'allowfullscreen', 'sandbox'],
    FORCE_BODY: true,
  });

  // 8. Swap math placeholders back to KaTeX-target elements
  let finalHtml = cleanHtml.replace(/%%MATH_BLOCK_(\d+)%%/g, (match, index) => {
    const math = mathBlocks[parseInt(index, 10)];
    return `<div class="sds-math-block" data-math="${encodeURIComponent(math)}"></div>`;
  });

  finalHtml = finalHtml.replace(/%%MATH_INLINE_(\d+)%%/g, (match, index) => {
    const math = mathInlines[parseInt(index, 10)];
    return `<span class="sds-math-inline" data-math="${encodeURIComponent(math)}"></span>`;
  });

  return finalHtml;
}

/**
 * Utility to render KaTeX nodes in a DOM element.
 * Query all math containers inside `containerRef`, decode their content, and render them.
 */
export function renderMathInElement(domElement) {
  if (!domElement) return;

  // Render block math elements
  const blocks = domElement.querySelectorAll('.sds-math-block');
  blocks.forEach((el) => {
    const rawMath = el.getAttribute('data-math');
    if (rawMath && !el.hasAttribute('data-math-done')) {
      try {
        katex.render(decodeURIComponent(rawMath), el, {
          displayMode: true,
          throwOnError: false,
        });
        el.setAttribute('data-math-done', 'true');
      } catch (err) {
        console.error('KaTeX block error:', err);
      }
    }
  });

  // Render inline math elements
  const inlines = domElement.querySelectorAll('.sds-math-inline');
  inlines.forEach((el) => {
    const rawMath = el.getAttribute('data-math');
    if (rawMath && !el.hasAttribute('data-math-done')) {
      try {
        katex.render(decodeURIComponent(rawMath), el, {
          displayMode: false,
          throwOnError: false,
        });
        el.setAttribute('data-math-done', 'true');
      } catch (err) {
        console.error('KaTeX inline error:', err);
      }
    }
  });
}
