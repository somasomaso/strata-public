/* eslint-disable react-hooks/preserve-manual-memoization */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useCourseContext } from '../context/CourseContext';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../utils/supabase';
import DocumentRenderer from '../components/DocumentRenderer';

const isPromptUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const cleanUrl = url.trim();
  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://') || cleanUrl.startsWith('data:') || cleanUrl.startsWith('/') || cleanUrl.startsWith('./')) {
    return false;
  }
  const is4DigitCode = /^[0-9A-Z]{4}$/i.test(cleanUrl);
  if (is4DigitCode) {
    return false;
  }
  return true;
};

const validateBlock = (b, path) => {
  if (!b || typeof b !== 'object') {
    return `${path} must be an object.`;
  }
  const supportedTypes = [
    'heading', 'text', 'pull-quote', 'footnote-list', 'list', 'definition-list', 'timeline',
    'callout-box', 'media', 'image', 'table', 'comparison-table', 'data-grid', 'chart', 'stat-card-group',
    'code', 'math-block', 'columns', 'card', 'accordion', 'tabs', 'quiz', 'matching', 'divider', 'spacer',
    'form-field', 'audio-player', 'video-player', 'file-download', 'interactive-map', 'heatmap', 'toc', 'index', 'breadcrumbs', 'pagination',
    'keynote',
    'title-block', 'diff', 'stepper', 'toggle', 'figure', 'progress-bar',
    'callout-banner', 'quote-block', 'key-points', 'image-grid', 'metric-row', 'alert', 'steps-list', 'tag-cloud', 'reading-progress', 'section-intro',
    'sandbox', 'graph'
  ];
  if (!supportedTypes.includes(b.type)) {
    return `${path} has an invalid type: "${b.type}".`;
  }
  
  // Validate recursive container types
  if (b.type === 'columns') {
    if (!Array.isArray(b.cols)) {
      return `${path} "cols" must be an array of column arrays.`;
    }
    for (let cIdx = 0; cIdx < b.cols.length; cIdx++) {
      const col = b.cols[cIdx];
      if (!Array.isArray(col)) {
        return `${path} column index ${cIdx} must be an array of blocks.`;
      }
      for (let sbIdx = 0; sbIdx < col.length; sbIdx++) {
        const err = validateBlock(col[sbIdx], `${path} col[${cIdx}] block[${sbIdx}]`);
        if (err) return err;
      }
    }
  } else if (b.type === 'card' || b.type === 'accordion') {
    if (!Array.isArray(b.blocks)) {
      return `${path} "blocks" must be an array.`;
    }
    for (let sbIdx = 0; sbIdx < b.blocks.length; sbIdx++) {
      const err = validateBlock(b.blocks[sbIdx], `${path} block[${sbIdx}]`);
      if (err) return err;
    }
  } else if (b.type === 'tabs') {
    if (!Array.isArray(b.items)) {
      return `${path} "items" must be an array.`;
    }
    for (let tIdx = 0; tIdx < b.items.length; tIdx++) {
      const tab = b.items[tIdx];
      if (!tab || typeof tab !== 'object') {
        return `${path} tab index ${tIdx} must be an object.`;
      }
      if (typeof tab.title !== 'string' || tab.title.trim() === '') {
        return `${path} tab index ${tIdx} must have a valid string "title".`;
      }
      if (!Array.isArray(tab.blocks)) {
        return `${path} tab "${tab.title}" must have a "blocks" array.`;
      }
      for (let sbIdx = 0; sbIdx < tab.blocks.length; sbIdx++) {
        const err = validateBlock(tab.blocks[sbIdx], `${path} tab "${tab.title}" block[${sbIdx}]`);
        if (err) return err;
      }
    }
  }

  // Type-specific field validations
  if (b.type === 'heading') {
    if (typeof b.text !== 'string' || b.text.trim() === '') {
      return `${path} must have a valid string "text".`;
    }
    if (b.level !== undefined && (!Number.isInteger(b.level) || b.level < 1 || b.level > 6)) {
      return `${path} "level" must be between 1 and 6.`;
    }
  } else if (b.type === 'text') {
    if (typeof b.text !== 'string' || b.text.trim() === '') {
      return `${path} must have a valid string "text".`;
    }
  } else if (b.type === 'pull-quote') {
    if (typeof b.text !== 'string' || b.text.trim() === '') {
      return `${path} must have a valid string "text".`;
    }
  } else if (b.type === 'callout-box') {
    if (typeof b.content !== 'string' || b.content.trim() === '') {
      return `${path} must have a valid string "content".`;
    }
  } else if (b.type === 'image' || b.type === 'media') {
    if (!b.mermaid && (typeof b.url !== 'string' || b.url.trim() === '')) {
      return `${path} must have a valid string "url" or "mermaid" diagram source.`;
    }
  } else if (b.type === 'file-download') {
    if (typeof b.url !== 'string' || b.url.trim() === '') {
      return `${path} must have a valid string "url".`;
    }
  } else if (b.type === 'quiz' || b.type === 'matching') {
    if (!b.data || typeof b.data !== 'object') {
      return `${path} must have a "data" object.`;
    }
  } else if (b.type === 'chart') {
    if (!Array.isArray(b.data)) {
      return `${path} "data" must be an array.`;
    }
  } else if (b.type === 'code') {
    if (typeof b.code !== 'string') {
      return `${path} "code" must be a string.`;
    }
  } else if (b.type === 'math-block') {
    if (typeof b.equation !== 'string') {
      return `${path} "equation" must be a string.`;
    }
  } else if (b.type === 'sandbox') {
    if (!b.url && !b.html) {
      return `${path} "sandbox" must have either "url" or "html" content.`;
    }
  } else if (b.type === 'graph') {
    if (b.equations !== undefined && !Array.isArray(b.equations)) {
      return `${path} "equations" must be an array of string formulas.`;
    }
    if (b.lines !== undefined) {
      if (!Array.isArray(b.lines)) {
        return `${path} "lines" must be an array of coordinate line specifications.`;
      }
      for (let i = 0; i < b.lines.length; i++) {
        const line = b.lines[i];
        if (!line || typeof line !== 'object') {
          return `${path} "lines[${i}]" must be an object.`;
        }
        if (!Array.isArray(line.points)) {
          return `${path} "lines[${i}].points" must be an array of coordinate pairs.`;
        }
        for (let j = 0; j < line.points.length; j++) {
          const pt = line.points[j];
          if (!Array.isArray(pt) || pt.length !== 2 || typeof pt[0] !== 'number' || typeof pt[1] !== 'number') {
            return `${path} "lines[${i}].points[${j}]" must be a numeric coordinate pair [x, y].`;
          }
        }
        if (line.style !== undefined && !['solid', 'dashed', 'dotted'].includes(line.style)) {
          return `${path} "lines[${i}].style" must be "solid", "dashed", or "dotted".`;
        }
        if (line.color !== undefined && typeof line.color !== 'string') {
          return `${path} "lines[${i}].color" must be a CSS color string.`;
        }
        if (line.width !== undefined && typeof line.width !== 'number') {
          return `${path} "lines[${i}].width" must be a number.`;
        }
      }
    }
  }
  return null;
};

const validateUploadedJson = (json) => {
  if (!json || typeof json !== 'object') return 'JSON must be an object.';
  
  if (json.type === 'quiz') {
    if (!Array.isArray(json.questions) || json.questions.length === 0) {
      return 'JSON must contain a "questions" array with at least one question.';
    }
    if (json.timeLimit !== undefined) {
      if (!Number.isInteger(json.timeLimit) || json.timeLimit <= 0) {
        return '"timeLimit" must be a positive integer.';
      }
    }
    if (json.negativeMarking !== undefined && typeof json.negativeMarking !== 'boolean') {
      return '"negativeMarking" must be a boolean.';
    }
    if (json.penaltyPerWrong !== undefined) {
      if (typeof json.penaltyPerWrong !== 'number' || json.penaltyPerWrong < 0) {
        return '"penaltyPerWrong" must be a non-negative number.';
      }
    }
    if (json.hintPenalty !== undefined) {
      if (typeof json.hintPenalty !== 'number' || json.hintPenalty < 0 || json.hintPenalty > 1) {
        return '"hintPenalty" must be a number between 0.0 and 1.0 inclusive.';
      }
    }

    // Validate Sections
    const sectionIds = new Set();
    if (json.sections !== undefined) {
      if (!Array.isArray(json.sections)) {
        return '"sections" must be an array.';
      }
      for (let i = 0; i < json.sections.length; i++) {
        const sec = json.sections[i];
        const secNum = i + 1;
        if (!sec || typeof sec !== 'object') {
          return `Section ${secNum} must be an object.`;
        }
        if (typeof sec.id !== 'string' || sec.id.trim() === '') {
          return `Section ${secNum} must have a valid string "id".`;
        }
        if (sectionIds.has(sec.id)) {
          return `Section ${secNum} has a duplicate ID: "${sec.id}".`;
        }
        sectionIds.add(sec.id);

        if (typeof sec.title !== 'string' || sec.title.trim() === '') {
          return `Section "${sec.id}" must have a valid string "title".`;
        }
        if (sec.marksPerQuestion !== undefined) {
          if (typeof sec.marksPerQuestion !== 'number' || sec.marksPerQuestion <= 0) {
            return `Section "${sec.id}" "marksPerQuestion" must be a positive number.`;
          }
        }
        if (sec.penaltyPerWrong !== undefined) {
          if (typeof sec.penaltyPerWrong !== 'number' || sec.penaltyPerWrong < 0) {
            return `Section "${sec.id}" "penaltyPerWrong" must be a non-negative number.`;
          }
        }
        if (sec.hintPenalty !== undefined) {
          if (typeof sec.hintPenalty !== 'number' || sec.hintPenalty < 0 || sec.hintPenalty > 1) {
            return `Section "${sec.id}" "hintPenalty" must be a number between 0.0 and 1.0 inclusive.`;
          }
        }
      }
    }

    // Validate Questions
    for (let i = 0; i < json.questions.length; i++) {
      const q = json.questions[i];
      const qNum = i + 1;
      if (typeof q.question !== 'string' || q.question.trim() === '') {
        return `Question ${qNum} must have a valid "question" text string.`;
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        return `Question ${qNum} "options" must be an array with at least 2 items.`;
      }
      for (let oIdx = 0; oIdx < q.options.length; oIdx++) {
        if (typeof q.options[oIdx] !== 'string') {
          return `Question ${qNum} option ${oIdx + 1} must be a string.`;
        }
      }

      const type = q.type || 'single-select';
      if (!['single-select', 'multi-select', 'true-false'].includes(type)) {
        return `Question ${qNum} has an invalid "type" ("${type}"). Supported types: "single-select", "multi-select", "true-false".`;
      }

      // Section Reference Validation
      if (q.sectionId !== undefined) {
        if (typeof q.sectionId !== 'string' || !sectionIds.has(q.sectionId)) {
          return `Question ${qNum} specifies an unknown or invalid "sectionId" ("${q.sectionId}").`;
        }
      }

      // Custom Marks and Penalty Validation
      if (q.marks !== undefined) {
        if (typeof q.marks !== 'number' || q.marks <= 0) {
          return `Question ${qNum} "marks" must be a positive number.`;
        }
      }
      if (q.penalty !== undefined) {
        if (typeof q.penalty !== 'number' || q.penalty < 0) {
          return `Question ${qNum} "penalty" must be a non-negative number.`;
        }
      }
      if (q.hintPenalty !== undefined) {
        if (typeof q.hintPenalty !== 'number' || q.hintPenalty < 0 || q.hintPenalty > 1) {
          return `Question ${qNum} "hintPenalty" must be a number between 0.0 and 1.0 inclusive.`;
        }
      }

      if (type === 'multi-select') {
        if (!Array.isArray(q.correctIndices) || q.correctIndices.length === 0) {
          return `Question ${qNum} is "multi-select" and must have a "correctIndices" array of integers.`;
        }
        for (let cIdx = 0; cIdx < q.correctIndices.length; cIdx++) {
          const val = q.correctIndices[cIdx];
          if (!Number.isInteger(val) || val < 0 || val >= q.options.length) {
            return `Question ${qNum} "correctIndices" contains an invalid index: ${val}. Option indices must be between 0 and ${q.options.length - 1}.`;
          }
        }
      } else if (type === 'true-false') {
        if (q.options.length !== 2) {
          return `Question ${qNum} is "true-false" and must have exactly 2 options.`;
        }
        const val = q.correctIndex;
        if (!Number.isInteger(val) || val < 0 || val > 1) {
          return `Question ${qNum} is "true-false" and "correctIndex" must be 0 or 1.`;
        }
      } else {
        // single-select
        const val = q.correctIndex;
        if (!Number.isInteger(val) || val < 0 || val >= q.options.length) {
          return `Question ${qNum} "correctIndex" must be a valid integer between 0 and ${q.options.length - 1}.`;
        }
      }
    }
  } else if (json.type === 'matching') {
    if (!Array.isArray(json.pairs) || json.pairs.length === 0) {
      return 'JSON must contain a "pairs" array with at least one pair.';
    }
    if (json.timeLimit !== undefined) {
      if (!Number.isInteger(json.timeLimit) || json.timeLimit <= 0) {
        return '"timeLimit" must be a positive integer.';
      }
    }
    if (json.negativeMarking !== undefined && typeof json.negativeMarking !== 'boolean') {
      return '"negativeMarking" must be a boolean.';
    }
    if (json.penaltyPerWrong !== undefined) {
      if (typeof json.penaltyPerWrong !== 'number' || json.penaltyPerWrong < 0) {
        return '"penaltyPerWrong" must be a non-negative number.';
      }
    }
    if (json.hintPenalty !== undefined) {
      if (typeof json.hintPenalty !== 'number' || json.hintPenalty < 0) {
        return '"hintPenalty" must be a non-negative number.';
      }
    }

    const pairIds = new Set();
    for (let i = 0; i < json.pairs.length; i++) {
      const p = json.pairs[i];
      const pNum = i + 1;
      if (!p || typeof p !== 'object') {
        return `Pair ${pNum} must be an object.`;
      }
      if (typeof p.id !== 'string' || p.id.trim() === '') {
        return `Pair ${pNum} must have a valid string "id".`;
      }
      if (pairIds.has(p.id)) {
        return `Pair ${pNum} has a duplicate ID: "${p.id}".`;
      }
      pairIds.add(p.id);

      if (typeof p.left !== 'string' || p.left.trim() === '') {
        return `Pair ${pNum} must have a valid string "left".`;
      }
      if (typeof p.right !== 'string' || p.right.trim() === '') {
        return `Pair ${pNum} must have a valid string "right".`;
      }

      if (p.marks !== undefined) {
        if (typeof p.marks !== 'number' || p.marks < 0) {
          return `Pair ${pNum} "marks" must be a non-negative number.`;
        }
      }
      if (p.penalty !== undefined) {
        if (typeof p.penalty !== 'number' || p.penalty < 0) {
          return `Pair ${pNum} "penalty" must be a non-negative number.`;
        }
      }
      if (p.hintPenalty !== undefined) {
        if (typeof p.hintPenalty !== 'number' || p.hintPenalty < 0) {
          return `Pair ${pNum} "hintPenalty" must be a non-negative number.`;
        }
      }
      if (p.hint !== undefined && typeof p.hint !== 'string') {
        return `Pair ${pNum} "hint" must be a string.`;
      }
    }
  } else if (json.type === 'document') {
    if (typeof json.title !== 'string' || json.title.trim() === '') {
      return 'Document must have a valid "title" string.';
    }
    if (!Array.isArray(json.blocks) || json.blocks.length === 0) {
      return 'Document must contain a "blocks" array with at least one block.';
    }
    for (let i = 0; i < json.blocks.length; i++) {
      const err = validateBlock(json.blocks[i], `Block ${i + 1}`);
      if (err) return err;
    }
  } else {
    return 'JSON "type" field must be "quiz", "matching", or "document".';
  }
  return null;
};

// ─── Upload Zone ─────────────────────────────────────────────────────────────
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

const addMediaItem = async (creatorId, mediaId, name, size, type, url) => {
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
};

const findPromptBlocks = (json) => {
  if (!json || json.type !== 'document' || !Array.isArray(json.blocks)) {
    return [];
  }
  const promptBlocks = [];
  json.blocks.forEach((block, idx) => {
    if (['image', 'media', 'screenshot', 'video-player', 'audio-player', 'file-download', 'sandbox'].includes(block.type)) {
      if (isPromptUrl(block.url)) {
        promptBlocks.push({
          index: idx,
          blockId: block.id || `block_${idx}`,
          type: block.type,
          prompt: block.url
        });
      }
    }
  });
  return promptBlocks;
};

function UploadZone({ courseId, chapterId, id, isReadOnly }) {
  const inputRef = useRef(null);
  const { getChapterFile, uploadChapterFile, removeChapterFile } = useCourseContext();
  const fileInfo = getChapterFile(chapterId, courseId);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState('');
  
  const { user: currentUser } = useAuth();
  const [pendingFile, setPendingFile] = useState(null);
  const [pendingJson, setPendingJson] = useState(null);
  const [missingMediaItems, setMissingMediaItems] = useState([]);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [urlInputs, setUrlInputs] = useState({});
  const [assetModes, setAssetModes] = useState({});

  const handleClick = () => {
    if (isReadOnly) return;
    if (!fileInfo) inputRef.current?.click();
  };

  const processUploadedFile = async (file) => {
    if (file.name.endsWith('.json')) {
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const valError = validateUploadedJson(json);
        if (valError) {
          setError(valError);
          return;
        }

        // Scan for prompt URLs
        const promptBlocks = findPromptBlocks(json);
        if (promptBlocks.length > 0) {
          setPendingFile(file);
          setPendingJson(json);
          setMissingMediaItems(promptBlocks.map(item => ({
            ...item,
            file: null,
            uploading: false,
            progress: 0,
            error: null,
            resolvedId: null
          })));
          setShowMediaModal(true);
          return;
        }
      } catch (err) {
        setError('Failed to parse JSON file: ' + err.message);
        return;
      }
    }

    // Normal upload
    setUploading(true);
    try {
      await uploadChapterFile(courseId, chapterId, file);
    } catch (err) {
      setError(err?.message || 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e) => {
    setError('');
    const f = e.target.files?.[0];
    if (f) {
      if (!f.name.endsWith('.html') && !f.name.endsWith('.json')) {
        setError('Only .html or .json files are supported!');
        return;
      }
      await processUploadedFile(f);
    }
    e.target.value = '';
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    if (isReadOnly) return;
    setIsDragOver(false);
    setError('');
    
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    
    if (!f.name.endsWith('.html') && !f.name.endsWith('.json')) {
      setError('Only .html or .json files are supported!');
      return;
    }
    await processUploadedFile(f);
  };

  const handleMissingMediaUpload = async (index, file) => {
    const item = missingMediaItems[index];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');

    if ((item.type === 'image' || item.type === 'screenshot') && !isImage) {
      alert("Please upload an image file.");
      return;
    }
    if (item.type === 'audio-player' && !isAudio) {
      alert("Please upload an audio file.");
      return;
    }
    if (item.type === 'video-player' && !isVideo) {
      alert("Please upload a video file.");
      return;
    }
    if (item.type === 'sandbox' && !file.name.toLowerCase().endsWith('.html') && file.type !== 'text/html') {
      alert("Please upload a self-contained HTML file (.html) for the interactive sandbox block.");
      return;
    }

    setMissingMediaItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], uploading: true, progress: 0, error: null };
      return updated;
    });

    try {
      if (isVideo) {
        const duration = await checkMediaDuration(file);
        if (duration && duration > 180) {
          throw new Error("Videos longer than 3 minutes must be hosted on YouTube. Catbox.moe is reserved for short HD videos under 3 minutes.");
        }
      }

      const url = await uploadToCatbox(file, (pct) => {
        setMissingMediaItems(prev => {
          const updated = [...prev];
          updated[index] = { ...updated[index], progress: pct };
          return updated;
        });
      });

      const creatorId = currentUser?.id || 'unknown';
      const mediaId = await generateUniqueMediaId(creatorId);

      await addMediaItem(creatorId, mediaId, file.name, file.size, file.type, url);

      const storedMedia = localStorage.getItem('strata_uploaded_media');
      let currentList = [];
      if (storedMedia) {
        try {
          currentList = JSON.parse(storedMedia);
        } catch (e) {}
      }
      const newItem = {
        id: mediaId,
        name: file.name,
        size: file.size,
        type: file.type,
        url,
        createdAt: new Date().toISOString()
      };
      localStorage.setItem('strata_uploaded_media', JSON.stringify([newItem, ...currentList]));

      setMissingMediaItems(prev => {
        const updated = [...prev];
        updated[index] = { ...updated[index], uploading: false, resolvedId: mediaId, progress: 100 };
        return updated;
      });
    } catch (err) {
      setMissingMediaItems(prev => {
        const updated = [...prev];
        updated[index] = { ...updated[index], uploading: false, error: err.message };
        return updated;
      });
    }
  };

  const handleImportDocument = async () => {
    const finalJson = { ...pendingJson };
    missingMediaItems.forEach(item => {
      finalJson.blocks[item.index].url = item.resolvedId;
    });

    const jsonStr = JSON.stringify(finalJson, null, 2);
    const modifiedFile = new File([jsonStr], pendingFile.name, { type: 'application/json' });

    setUploading(true);
    setShowMediaModal(false);
    try {
      await uploadChapterFile(courseId, chapterId, modifiedFile);
    } catch (err) {
      setError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setPendingFile(null);
      setPendingJson(null);
      setMissingMediaItems([]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  if (uploading) {
    return (
      <div className="upload-zone has-file" id={`upload-zone-${id}`} style={{ cursor: 'default' }}>
        <div className="upload-text" style={{ color: 'var(--accent)' }}>
          <strong>Uploading…</strong>
        </div>
      </div>
    );
  }

  if (fileInfo) {
    return (
      <div className="upload-zone has-file" id={`upload-zone-${id}`}>
        <div className="file-chip">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
            <polyline points="13 2 13 9 20 9"></polyline>
          </svg>
          {fileInfo.name}
          {!isReadOnly && (
            <span
              className="file-chip-remove"
              id={`remove-file-${id}`}
              onClick={(e) => { e.stopPropagation(); removeChapterFile(courseId, chapterId); }}
              title="Remove file"
            >x</span>
          )}
        </div>
        <div className="upload-text upload-text--success">
          Uploaded — will display in learning view
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={`upload-zone ${isDragOver ? 'dragover' : ''}`}
        id={`upload-zone-${id}`}
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          border: isDragOver ? '2px dashed var(--accent)' : undefined,
          background: isDragOver ? 'var(--bg)' : undefined,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".html,.json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ color: 'var(--text-light)' }}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="17 8 12 3 7 8"></polyline>
          <line x1="12" y1="3" x2="12" y2="15"></line>
        </svg>
        <div className="upload-text"><strong>Click to upload</strong> or drag &amp; drop<br />HTML, Quiz, Matching, or Document JSON file</div>
        {error && (
          <div className="upload-zone__error" style={{ color: 'var(--error)', fontSize: '11px', marginTop: '4px' }}>
            {error}
          </div>
        )}
      </div>

      {/* Missing Media Requirements Uploader Modal */}
      {showMediaModal && (
        <div className="modal-overlay">
          <div className="sds-modal-card sds-modal-card--mid">
            <div className="sds-modal-header">
              <h3 className="sds-modal-title">Required Media Assets ({missingMediaItems.filter(x => !x.resolvedId).length} Left)</h3>
              <button className="modal-close" onClick={() => { setShowMediaModal(false); setPendingJson(null); setPendingFile(null); }}>×</button>
            </div>
            <p className="sds-modal-desc">
              Please upload a file for each of the detected prompts below. Once uploaded, files are hosted on Catbox.moe and their local IDs will automatically update the chapter's JSON code.
            </p>
            <div className="sds-modal-body">
              <div className="sds-req-list">
                {missingMediaItems.map((item, idx) => {
                  const fileInputRef = React.createRef();
                  const isDone = !!item.resolvedId;
                  const acceptTypes = item.type === 'audio-player' ? 'audio/*' : item.type === 'video-player' ? 'video/*' : item.type === 'file-download' ? '*' : 'image/*';
                  
                  return (
                    <div key={item.blockId} className="sds-req-item">
                      <div className="sds-req-info">
                        <div className="sds-req-label">
                          <span className="sds-req-index">Asset {idx + 1} — {item.type.replace('-player', '')}</span>
                          <span className="sds-req-prompt">"{item.prompt}"</span>
                        </div>
                        <span className={`sds-req-status sds-req-status--${isDone ? 'uploaded' : 'pending'}`}>
                          {isDone ? 'Ready' : 'Pending'}
                        </span>
                      </div>
                      
                      <div className="sds-req-upload-row">
                        {!isDone && !item.uploading && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                            <div className="sds-req-mode-toggle" style={{ display: 'flex', gap: '4px', background: 'rgba(20, 18, 16, 0.03)', borderRadius: '6px', padding: '2px', width: 'fit-content' }}>
                              <button
                                type="button"
                                className={`sds-req-mode-btn ${(assetModes[item.blockId] || 'upload') === 'upload' ? 'active' : ''}`}
                                onClick={() => setAssetModes(prev => ({ ...prev, [item.blockId]: 'upload' }))}
                                style={{
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 'bold',
                                  border: 'none',
                                  borderRadius: '4px',
                                  background: (assetModes[item.blockId] || 'upload') === 'upload' ? '#ffffff' : 'transparent',
                                  color: (assetModes[item.blockId] || 'upload') === 'upload' ? 'var(--accent)' : 'var(--text-light)',
                                  cursor: 'pointer',
                                  boxShadow: (assetModes[item.blockId] || 'upload') === 'upload' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                }}
                              >
                                Upload Local File
                              </button>
                              <button
                                type="button"
                                className={`sds-req-mode-btn ${(assetModes[item.blockId] || 'upload') === 'url' ? 'active' : ''}`}
                                onClick={() => setAssetModes(prev => ({ ...prev, [item.blockId]: 'url' }))}
                                style={{
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 'bold',
                                  border: 'none',
                                  borderRadius: '4px',
                                  background: (assetModes[item.blockId] || 'upload') === 'url' ? '#ffffff' : 'transparent',
                                  color: (assetModes[item.blockId] || 'upload') === 'url' ? 'var(--accent)' : 'var(--text-light)',
                                  cursor: 'pointer',
                                  boxShadow: (assetModes[item.blockId] || 'upload') === 'url' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                }}
                              >
                                Provide URL / ID
                              </button>
                            </div>

                            {(assetModes[item.blockId] || 'upload') === 'upload' ? (
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <input 
                                  type="file" 
                                  ref={fileInputRef}
                                  className="sds-req-file-input"
                                  accept={acceptTypes}
                                  style={{ display: 'none' }}
                                  onChange={(e) => handleMissingMediaUpload(idx, e.target.files?.[0])}
                                />
                                <button 
                                  className="sds-req-upload-btn"
                                  onClick={() => fileInputRef.current?.click()}
                                >
                                  Choose File
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', maxWidth: '500px' }}>
                                <input
                                  type="text"
                                  className="sds-form-input"
                                  style={{ padding: '6px 8px', fontSize: '12px', height: '30px', margin: 0, flex: 1 }}
                                  placeholder="Paste absolute URL or 4-digit code..."
                                  value={urlInputs[item.blockId] || ''}
                                  onChange={(e) => setUrlInputs(prev => ({ ...prev, [item.blockId]: e.target.value }))}
                                />
                                <button
                                  className="sds-req-upload-btn"
                                  style={{ height: '30px', padding: '0 12px', whiteSpace: 'nowrap' }}
                                  onClick={() => {
                                    const val = (urlInputs[item.blockId] || '').trim();
                                    if (val) {
                                      setMissingMediaItems(prev => {
                                        const updated = [...prev];
                                        updated[idx] = { ...updated[idx], resolvedId: val };
                                        return updated;
                                      });
                                    }
                                  }}
                                >
                                  Use URL
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {item.uploading && (
                          <div className="sds-req-progress-container">
                            <div className="sds-req-progress-bar">
                              <div className="sds-req-progress-fill" style={{ width: `${item.progress}%` }} />
                            </div>
                            <span className="sds-req-progress-text">{item.progress}%</span>
                          </div>
                        )}
                        
                        {isDone && (
                          <div className="sds-req-success-info" style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                            <span>✓ {/^(http|https|\/)/i.test(item.resolvedId) ? 'URL Linked!' : 'Uploaded successfully!'}</span>
                            <code style={{ fontSize: '11px', background: 'rgba(5,150,105,0.1)', padding: '2px 6px', borderRadius: '2px' }}>
                              {/^(http|https|\/)/i.test(item.resolvedId) ? 'URL' : 'ID'}: {item.resolvedId}
                            </code>
                            <button
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--error)',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 'bold',
                                marginLeft: 'auto',
                                padding: '2px 6px'
                              }}
                              onClick={() => {
                                setMissingMediaItems(prev => {
                                  const updated = [...prev];
                                  updated[idx] = { ...updated[idx], resolvedId: null };
                                  return updated;
                                });
                                setUrlInputs(prev => ({ ...prev, [item.blockId]: '' }));
                              }}
                            >
                              Undo
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {item.error && (
                        <div className="sds-req-error">⚠ {item.error}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="sds-modal-footer">
              <Button variant="secondary" onClick={() => { setShowMediaModal(false); setPendingJson(null); setPendingFile(null); }}>Cancel</Button>
              <Button 
                disabled={missingMediaItems.some(x => !x.resolvedId)}
                onClick={handleImportDocument}
              >
                Import Document
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Course Editor Page ───────────────────────────────────────────────────────
export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { courses, saveCourse, publishCourse, deleteCourse } = useCourseContext();
  const { user: currentUser } = useAuth();
  const authUser = currentUser;
  
  const course = courses.find(c => c.id === id);
  const isAdmin = authUser?.role === 'admin';
  const isReadOnly = course && currentUser && course.creatorId !== currentUser.id && !isAdmin;
  
  // Selection view states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Edit view states
  const [activeTab, setActiveTab] = useState('curriculum'); // 'curriculum' | 'settings'
  const [saved, setSaved] = useState(false);
  const [activeModule, setActiveModule] = useState(0);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseLevel, setCourseLevel] = useState('Beginner');
  const [courseTag, setCourseTag] = useState('');
  const [courseCategory, setCourseCategory] = useState('Technology');
  const [courseCoverPhoto, setCourseCoverPhoto] = useState('');
  const [learningPoints, setLearningPoints] = useState('');
  const [modules, setModules] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const needsSaveRef = useRef(false);
  const latestStateRef = useRef(null);
  const initialLoadDone = useRef(false);
  const loadedCourseIdRef = useRef(null);
  const courseRef = useRef(course);

  // Maintain the latest state in ref to avoid stale values during queued saving
  useEffect(() => {
    latestStateRef.current = {
      courseTitle,
      courseDesc,
      courseLevel,
      courseTag,
      courseCategory,
      courseCoverPhoto,
      learningPoints,
      modules
    };
  }, [courseTitle, courseDesc, courseLevel, courseTag, courseCategory, courseCoverPhoto, learningPoints, modules]);

  useEffect(() => {
    courseRef.current = course;
  }, [course]);

  // Reset loaded ref on ID change to ensure correct load behavior
  useEffect(() => {
    loadedCourseIdRef.current = null;
  }, [id]);

  // Mark initial load as done after first render cycle
  useEffect(() => {
    const timer = setTimeout(() => { initialLoadDone.current = true; }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Filter courses current user can access (own courses if not admin, all if admin)
  const userCourses = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return courses;
    return courses.filter(c => c.creatorId === currentUser.id);
  }, [courses, currentUser, isAdmin]);

  const filteredCourses = useMemo(() => {
    return userCourses.filter(c => {
      const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (c.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [userCourses, searchQuery, categoryFilter]);

  const executeSave = useCallback(async () => {
    if (isSavingRef.current) {
      needsSaveRef.current = true;
      return;
    }
    isSavingRef.current = true;
    setIsSaving(true);
    needsSaveRef.current = false;

    try {
      const {
        courseTitle: latestTitle,
        courseDesc: latestDesc,
        courseLevel: latestLevel,
        courseTag: latestTag,
        courseCategory: latestCategory,
        courseCoverPhoto: latestCoverPhoto,
        learningPoints: latestLearningPoints,
        modules: latestModules
      } = latestStateRef.current;

      const updatedCourse = {
        ...courseRef.current,
        title: latestTitle,
        description: latestDesc,
        level: latestLevel,
        tag: latestTag,
        category: latestCategory,
        coverPhoto: latestCoverPhoto,
        learningPoints: latestLearningPoints.split('\n').filter(p => p.trim() !== ''),
        curriculum: latestModules.map((mod, i) => ({
          ...mod,
          num: `MODULE 0${i + 1}`,
          chapters: mod.items.length,
          hours: mod.items.length > 0 ? `${mod.items.length * 2} hours` : '—'
        })),
        modules: latestModules.length,
        totalChapters: latestModules.reduce((sum, mod) => sum + mod.items.flatMap(item => [item, ...(item.subItems || [])]).length, 0),
        lastUpdated: 'Just now'
      };

      await saveCourse(updatedCourse);
    } catch (error) {
      console.error('Error during autosave:', error);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
      if (needsSaveRef.current) {
        executeSave();
      }
    }
  }, [saveCourse]);

  // Debounced auto-save when modules change
  useEffect(() => {
    if (!courseRef.current || !initialLoadDone.current) return;
    
    // Check if form is dirty compared to current DB state
    const baseCourse = courseRef.current;
    const baseModules = (baseCourse.curriculum || []).map(mod => ({
      ...mod,
      items: (mod.items || []).map(item => ({
        ...item,
        subItems: item.subItems ? [...item.subItems] : [],
      })),
    }));
    
    const hasTitleChanged = courseTitle !== baseCourse.title;
    const hasDescChanged = courseDesc !== (baseCourse.description || '');
    const hasLevelChanged = courseLevel !== (baseCourse.level || 'Beginner');
    const hasTagChanged = courseTag !== (baseCourse.tag || '');
    const hasCategoryChanged = courseCategory !== (baseCourse.category || 'Technology');
    const hasCoverPhotoChanged = courseCoverPhoto !== (baseCourse.coverPhoto || '');
    const hasLearningPointsChanged = learningPoints !== (baseCourse.learningPoints || []).join('\n');
    const hasModulesChanged = JSON.stringify(modules) !== JSON.stringify(baseModules);

    if (!hasTitleChanged && !hasDescChanged && !hasLevelChanged && !hasTagChanged && 
        !hasCategoryChanged && !hasCoverPhotoChanged && !hasLearningPointsChanged && !hasModulesChanged) {
      return;
    }

    if (isSavingRef.current) {
      needsSaveRef.current = true;
      return;
    }

    const timer = setTimeout(async () => {
      await executeSave();
    }, 1000); // 1 second debounce
    
    return () => clearTimeout(timer);
  }, [modules, courseTitle, courseDesc, courseLevel, courseTag, courseCategory, courseCoverPhoto, learningPoints, executeSave]);

  // Setup redirection for new course creation
  useEffect(() => {
    if (id === 'new' && !course) {
      const newCourse = {
        id: 'new',
        title: 'Untitled Course',
        description: 'Describe what students will learn in this course.',
        tag: 'New',
        category: 'Technology',
        creatorId: currentUser?.id || 'unknown',
        modules: 0,
        totalChapters: 0,
        hours: 0,
        enrolled: 0,
        completionRate: 0,
        level: 'Beginner',
        status: 'draft',
        lastUpdated: 'Just now',
        learningPoints: [],
        curriculum: [],
        discussion: []
      };

      const createAndRedirect = async () => {
        const savedId = await saveCourse(newCourse);
        navigate(`/editor/${savedId}`, { replace: true });
      };
      createAndRedirect();
    }
  }, [id, navigate, saveCourse, currentUser?.id, course]);

  // Load course details
  useEffect(() => {
    if (course && loadedCourseIdRef.current !== id) {
      setCourseTitle(course.title);
      setCourseDesc(course.description || '');
      setCourseLevel(course.level || 'Beginner');
      setCourseTag(course.tag || '');
      setCourseCategory(course.category || 'Technology');
      setCourseCoverPhoto(course.coverPhoto || '');
      setLearningPoints((course.learningPoints || []).join('\n'));
      
      setModules((course.curriculum || []).map(mod => ({
        ...mod,
        items: (mod.items || []).map(item => ({
          ...item,
          subItems: item.subItems ? [...item.subItems] : [],
        })),
      })));
      loadedCourseIdRef.current = id;
    }
  }, [course, id]);

  const handleDeleteCourse = async (e, courseId, courseTitle) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${courseTitle}"? This action cannot be undone.`)) {
      await deleteCourse(courseId);
    }
  };

  const addModule = () => {
    setModules(prev => [...prev, {
      id: `m_${crypto.randomUUID()}`,
      num: `MODULE 0${prev.length + 1}`,
      title: `New Module ${prev.length + 1}`,
      chapters: 0,
      hours: '—',
      items: [],
    }]);
  };

  const addChapter = (modIdx) => {
    const newId = `ch_${crypto.randomUUID()}`;
    setModules(prev => {
      const next = [...prev];
      next[modIdx] = {
        ...next[modIdx],
        items: [...next[modIdx].items, {
          id: newId, type: 'chapter', title: 'New Chapter', duration: '—', locked: false, hasChildren: false, subItems: [], maxXp: 100,
        }],
      };
      return next;
    });
  };

  const addSubChapter = (modIdx, itemIdx) => {
    const newId = `sub_${crypto.randomUUID()}`;
    setModules(prev => prev.map((m, mi) => {
      if (mi !== modIdx) return m;
      return {
        ...m,
        items: m.items.map((item, ii) => {
          if (ii !== itemIdx) return item;
          return {
            ...item,
            hasChildren: true,
            subItems: [...(item.subItems || []), { id: newId, title: 'New Sub-chapter', duration: '—', locked: false, maxXp: 100 }],
          };
        }),
      };
    }));
  };

  const deleteItem = (modIdx, itemIdx) => {
    setModules(prev => {
      const next = [...prev];
      next[modIdx] = { ...next[modIdx], items: next[modIdx].items.filter((_, i) => i !== itemIdx) };
      return next;
    });
  };

  const deleteSubItem = (modIdx, itemIdx, subIdx) => {
    setModules(prev => prev.map((m, mi) => {
      if (mi !== modIdx) return m;
      return {
        ...m,
        items: m.items.map((item, ii) => {
          if (ii !== itemIdx) return item;
          const newSubs = item.subItems.filter((_, si) => si !== subIdx);
          return { ...item, subItems: newSubs, hasChildren: newSubs.length > 0 };
        }),
      };
    }));
  };

  const handleSave = async () => {
    if (!course) return;
    await executeSave();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

    // If no course selected (path /editor) or invalid course, render course selection screen
    if (!course && id !== 'new') {
      return (
        <div className="screen active course-editor-page-screen" style={{ overflowY: 'auto', position: 'relative' }}>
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

          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px', position: 'relative', zIndex: 2 }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '4px' }}>
                Creator Hub
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 600, color: 'var(--text)', letterSpacing: '-0.5px' }}>
                Course Editor
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
                Select a course below to edit, publish, or manage its content.
              </p>
            </div>
            <Button variant="primary" id="new-course-btn" onClick={() => navigate('/editor/new')} style={{ padding: '12px 24px', fontWeight: 600 }}>
              + Create New Course
            </Button>
          </div>

          {/* Search & Filter Bar */}
          <div style={{ display: 'flex', gap: '16px', marginBottom: '28px', background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(217, 213, 206, 0.7)', padding: '16px', position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search your courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  fontSize: '14px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface)',
                  outline: 'none',
                }}
              />
            </div>
            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{
                  padding: '10px 16px',
                  fontSize: '14px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface)',
                  outline: 'none',
                  minWidth: '160px',
                }}
              >
                <option value="All">All Categories</option>
                <option value="Technology">Technology</option>
                <option value="Science">Science</option>
                <option value="Design">Design</option>
                <option value="Business">Business</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Creative Writing">Creative Writing</option>
                <option value="Photography">Photography</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
          </div>

          {/* Course Grid */}
          {filteredCourses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', background: 'var(--white)', border: '1px dashed var(--border-strong)' }}>
              <svg width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" style={{ color: 'var(--text-light)', marginBottom: '16px' }}>
                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No courses found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
                {searchQuery || categoryFilter !== 'All' 
                  ? "Try resetting your search query or filters."
                  : "You haven't created any courses yet. Get started by clicking the button below."}
              </p>
              {!searchQuery && categoryFilter === 'All' && (
                <Button variant="primary" onClick={() => navigate('/editor/new')}>
                  Create your first course
                </Button>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
              {filteredCourses.map(c => {
                const modCount = c.curriculum?.length || 0;
                const totalChapters = c.totalChapters || 0;
                return (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/editor/${c.id}`)}
                    style={{
                      background: 'rgba(250, 250, 247, 0.82)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      border: '1px solid rgba(217, 213, 206, 0.7)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease-in-out',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                      position: 'relative'
                    }}
                    className="course-editor-card"
                  >
                    <div className="corner-bracket top-left"></div>
                    <div className="corner-bracket top-right"></div>
                    <div className="corner-bracket bottom-left"></div>
                    <div className="corner-bracket bottom-right"></div>
                    {/* Thumbnail banner */}
                    <div style={{
                      height: '160px',
                      background: c.coverPhoto ? `url(${c.coverPhoto}) center/cover no-repeat` : 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'flex-end',
                      padding: '12px'
                    }}>
                      {!c.coverPhoto && (
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(0,0,0,0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'var(--font-display)',
                          fontSize: '22px',
                          color: '#fff',
                          opacity: 0.9,
                          padding: '16px',
                          textAlign: 'center',
                          lineHeight: '1.3',
                          fontWeight: 600
                        }}>
                          {c.title}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '8px', zIndex: 1, width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{
                          background: 'var(--white)',
                          padding: '3px 8px',
                          fontSize: '10px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          {c.category}
                        </span>
                        <span className={`status ${c.status || 'draft'}`} style={{
                          background: 'var(--white)',
                          padding: '3px 8px',
                          fontSize: '10px',
                          fontWeight: 700,
                        }}>
                          {c.status === 'review' ? 'REVIEW' : (c.status || 'draft').toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px', lineHeight: '1.3' }}>{c.title}</h2>
                      <p style={{ 
                        color: 'var(--text-muted)', 
                        fontSize: '13px', 
                        lineBreak: 'anywhere', 
                        WebkitLineClamp: 2, 
                        display: '-webkit-box', 
                        WebkitBoxOrient: 'vertical', 
                        overflow: 'hidden', 
                        flex: 1, 
                        marginBottom: '16px',
                        lineHeight: '1.5'
                      }}>
                        {c.description || 'No description provided.'}
                      </p>
                      
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        fontSize: '11px', 
                        color: 'var(--text-light)', 
                        borderTop: '1px solid var(--border)', 
                        paddingTop: '12px' 
                      }}>
                        <span>{modCount} Modules · {totalChapters} Chapters</span>
                        <button
                          onClick={(e) => handleDeleteCourse(e, c.id, c.title)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--error)',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: '2px 6px',
                          }}
                          className="delete-course-link"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const currentModule = modules[activeModule];

  return (
    <div className="screen active course-editor-page-screen" style={{ position: 'relative', overflowX: 'hidden' }}>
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
        {activeTab === 'curriculum' && (
          <aside className="creator-sidebar" style={{ position: 'relative' }}>
            <div className="corner-bracket top-left"></div>
            <div className="corner-bracket top-right"></div>
            <div className="corner-bracket bottom-left"></div>
            <div className="corner-bracket bottom-right"></div>
            <div className="cs-group">
              <div className="cs-group-label">Navigation</div>
              <div
                className="cs-item"
                id="back-to-editor-list"
                onClick={() => navigate('/editor')}
              >
                <div className="cs-dot" style={{ opacity: 0 }}></div>
                ← Course List
              </div>
              <div
                className="cs-item"
                id="back-to-dashboard"
                onClick={() => navigate('/dashboard')}
              >
                <div className="cs-dot" style={{ opacity: 0 }}></div>
                ← Creator Studio
              </div>
            </div>
            <div className="cs-group" style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div className="cs-group-label">Course Outline</div>
              {modules.map((mod, i) => (
                <div
                  key={mod.id}
                  id={`sidebar-module-${i}`}
                  className={`cs-item ${activeModule === i ? 'active' : ''}`}
                  onClick={() => setActiveModule(i)}
                >
                  <div className="cs-dot"></div>
                  {mod.num.replace('MODULE ', 'Module ')}: <span className="cs-title-text" title={mod.title}>{mod.title}</span>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* ── Main ── */}
        <main className="creator-main" style={{ padding: '40px 52px', flex: 1, overflowY: 'auto' }}>
          {/* Back button visible in Settings page since sidebar is hidden */}
          {activeTab === 'settings' && (
            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
              <button 
                onClick={() => navigate('/editor')} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                ← Back to Course List
              </button>
              <button 
                onClick={() => navigate('/dashboard')} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                ← Creator Studio
              </button>
            </div>
          )}

          <div className="editor-header">
            <div>
              <div className="section-label" style={{ marginBottom: '4px' }}>
                Course Editor
                {isReadOnly && !isAdmin && <span style={{ color: 'var(--error)', marginLeft: '8px' }}>(Read-Only)</span>}
                {isAdmin && !isReadOnly && <Badge variant="red" style={{ marginLeft: '8px' }}>Admin Edit</Badge>}
              </div>
              <h1 className="editor-title">{courseTitle || 'Untitled Course'}</h1>
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              {course && <Button variant="outline" id="preview-btn" onClick={() => navigate(`/course/${course.id}`)}>Preview</Button>}
              {!isReadOnly && course && course.status === 'draft' && (
                <Button variant="primary" id="publish-course-btn" onClick={() => { publishCourse(course.id); }}>Publish</Button>
              )}
              {!isReadOnly && (
                <Button variant="primary" id="save-changes-btn" onClick={handleSave}>
                  {isSaving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
                </Button>
              )}
            </div>
          </div>

          {/* Organized View Tab bar */}
          <div className="editor-tabs" style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: '32px', gap: '24px' }}>
            <button
              onClick={() => setActiveTab('curriculum')}
              className={`editor-tab ${activeTab === 'curriculum' ? 'active' : ''}`}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'curriculum' ? '2px solid var(--accent)' : '2px solid transparent',
                padding: '12px 4px',
                fontSize: '14px',
                fontWeight: 600,
                color: activeTab === 'curriculum' ? 'var(--text)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              Curriculum & Content
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`editor-tab ${activeTab === 'settings' ? 'active' : ''}`}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'settings' ? '2px solid var(--accent)' : '2px solid transparent',
                padding: '12px 4px',
                fontSize: '14px',
                fontWeight: 600,
                color: activeTab === 'settings' ? 'var(--text)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              Course Settings
            </button>
          </div>

          {/* 1. Settings tab (Form + Live preview) */}
          {activeTab === 'settings' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '32px', alignItems: 'start' }}>
              {/* Left Form */}
              <div style={{ background: 'rgba(250, 250, 247, 0.82)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(217, 213, 206, 0.7)', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative' }}>
                <div className="corner-bracket top-left"></div>
                <div className="corner-bracket top-right"></div>
                <div className="corner-bracket bottom-left"></div>
                <div className="corner-bracket bottom-right"></div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, borderBottom: '1px solid var(--border)', paddingBottom: '10px', marginBottom: '8px' }}>
                  Course Metadata & Preferences
                </h3>
                
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ flex: 2 }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Course Title</label>
                    <input
                      type="text"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      disabled={isReadOnly}
                      style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Category</label>
                    <select
                      value={courseCategory}
                      onChange={(e) => setCourseCategory(e.target.value)}
                      disabled={isReadOnly}
                      style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none' }}
                    >
                      <option value="Technology">Technology</option>
                      <option value="Science">Science</option>
                      <option value="Design">Design</option>
                      <option value="Business">Business</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Creative Writing">Creative Writing</option>
                      <option value="Photography">Photography</option>
                      <option value="Finance">Finance</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Cover Photo URL</label>
                  <input
                    type="text"
                    value={courseCoverPhoto}
                    onChange={(e) => setCourseCoverPhoto(e.target.value)}
                    disabled={isReadOnly}
                    placeholder="https://images.unsplash.com/photo-..."
                    style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Difficulty Level</label>
                    <select
                      value={courseLevel}
                      onChange={(e) => setCourseLevel(e.target.value)}
                      disabled={isReadOnly}
                      style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none' }}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                      <option value="All levels">All levels</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Course Tag/Label</label>
                    <input
                      type="text"
                      value={courseTag}
                      onChange={(e) => setCourseTag(e.target.value)}
                      disabled={isReadOnly}
                      placeholder="e.g. Hot, New, Complete Guide"
                      style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Description</label>
                  <textarea
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                    disabled={isReadOnly}
                    style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none', minHeight: '80px', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Learning Points (One per line)</label>
                  <textarea
                    value={learningPoints}
                    onChange={(e) => setLearningPoints(e.target.value)}
                    disabled={isReadOnly}
                    placeholder="Understand mathematical foundations...&#10;Implement backpropagation..."
                    style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--border-strong)', background: isReadOnly ? 'var(--bg)' : 'var(--white)', outline: 'none', minHeight: '120px', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>
              </div>

              {/* Right Live Preview */}
              <div style={{ position: 'sticky', top: '24px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-light)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Live Card Preview
                </div>
                <div style={{
                  background: 'rgba(250, 250, 247, 0.82)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '1px solid rgba(217, 213, 206, 0.7)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative'
                }}>
                  <div className="corner-bracket top-left"></div>
                  <div className="corner-bracket top-right"></div>
                  <div className="corner-bracket bottom-left"></div>
                  <div className="corner-bracket bottom-right"></div>
                  <div style={{
                    height: '160px',
                    background: courseCoverPhoto ? `url(${courseCoverPhoto}) center/cover no-repeat` : 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'flex-end',
                    padding: '12px'
                  }}>
                    {!courseCoverPhoto && (
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(0,0,0,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-display)',
                        fontSize: '20px',
                        color: '#fff',
                        opacity: 0.9,
                        padding: '12px',
                        textAlign: 'center',
                        fontWeight: 600,
                        lineHeight: '1.2'
                      }}>
                        {courseTitle || 'Untitled Course'}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '8px', zIndex: 1, width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ background: 'var(--white)', padding: '2px 6px', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase' }}>
                        {courseCategory}
                      </span>
                      {courseTag && (
                        <span style={{ background: 'var(--accent)', color: '#fff', padding: '2px 6px', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase' }}>
                          {courseTag}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-light)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>
                      {courseLevel}
                    </div>
                    <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', lineHeight: '1.3' }}>
                      {courseTitle || 'Untitled Course'}
                    </h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', WebkitLineClamp: 3, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '54px', marginBottom: '12px', lineHeight: '1.5' }}>
                      {courseDesc || 'No description provided yet. Enter a description to see it here.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: 'var(--text-light)', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                      <span>{modules.length} Modules · {modules.reduce((sum, m) => sum + m.items.flatMap(item => [item, ...(item.subItems || [])]).length, 0)} Chapters</span>
                      <span>By {currentUser?.name || 'You'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Curriculum tab */}
          {activeTab === 'curriculum' && (
            <>
              <div className="callout" style={{ marginBottom: '32px' }}>
                <strong>HTML Chapter Upload:</strong> Strata supports raw HTML uploads for individual chapters.
                Upload your self-contained HTML files — they will be rendered live inside an iframe in the learning view.
                Students see exactly what you upload.
              </div>

              {modules.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 24px', background: 'var(--white)', border: '1px dashed var(--border-strong)', marginBottom: '24px' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>This course does not have any modules yet. Create one to get started.</p>
                  <Button variant="primary" onClick={addModule}>+ Add First Module</Button>
                </div>
              )}

              {modules.length > 0 && currentModule && (
                <div className="module-edit-card" key={currentModule.id} style={{ position: 'relative' }}>
                  <div className="corner-bracket top-left"></div>
                  <div className="corner-bracket top-right"></div>
                  <div className="corner-bracket bottom-left"></div>
                  <div className="corner-bracket bottom-right"></div>
                  <div className="mec-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                      <span>{currentModule.num} · </span>
                      <input
                        type="text"
                        value={currentModule.title}
                        onChange={(e) => {
                          const newTitle = e.target.value;
                          setModules(prev => prev.map((m, mi) => mi === activeModule ? { ...m, title: newTitle } : m));
                        }}
                        disabled={isReadOnly}
                        style={{
                          background: 'transparent',
                          border: isReadOnly ? 'none' : '1px dashed var(--border-strong)',
                          padding: '2px 6px',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          color: 'inherit',
                          outline: 'none',
                          flex: 1,
                        }}
                      />
                    </div>
                    {!isReadOnly && (
                      <Button
                        variant="ghost"
                        size="sm"
                        id={`add-chapter-btn-${activeModule}`}
                        onClick={() => addChapter(activeModule)}
                      >+ Add Chapter</Button>
                    )}
                  </div>
                  <div className="mec-body">
                    {currentModule.items.length === 0 && (
                      <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                        No chapters yet.{' '}
                        <span
                          style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}
                          onClick={() => addChapter(activeModule)}
                        >Add your first chapter →</span>
                      </div>
                    )}
                    {currentModule.items.map((item, itemIdx) => (
                      <React.Fragment key={item.id}>
                        {item.hasChildren && item.subItems?.length > 0 ? (
                          /* Parent chapter with sub-chapters */
                          <>
                            <div className="chapter-upload-row" id={`chapter-row-${item.id}`}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                                <Badge variant="default">Ch {itemIdx + 1}</Badge>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) => {
                                    const newTitle = e.target.value;
                                    setModules(prev => prev.map((m, mi) => mi !== activeModule ? m : {
                                      ...m,
                                      items: m.items.map((it, ii) => ii === itemIdx ? { ...it, title: newTitle } : it)
                                    }));
                                  }}
                                  disabled={isReadOnly}
                                  style={{
                                    background: 'transparent',
                                    border: isReadOnly ? 'none' : '1px dashed var(--border-strong)',
                                    padding: '2px 6px',
                                    fontSize: '13px',
                                    color: 'inherit',
                                    outline: 'none',
                                    flex: 1,
                                  }}
                                />
                                <span style={{ fontSize: '11px', color: 'var(--text-light)', marginLeft: '4px' }}>
                                  {item.subItems.length} sub-chapter{item.subItems.length !== 1 ? 's' : ''}
                                </span>
                              </div>
                              {!isReadOnly && (
                                <div className="cur-actions">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    id={`add-sub-${item.id}`}
                                    onClick={() => addSubChapter(activeModule, itemIdx)}
                                  >+ Sub-chapter</Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    style={{ color: 'var(--error)' }}
                                    id={`delete-chapter-${item.id}`}
                                    onClick={() => deleteItem(activeModule, itemIdx)}
                                  >Delete</Button>
                                </div>
                              )}
                            </div>
                            {item.subItems.map((sub, subIdx) => (
                              <div className="sub-chapter-upload-row" key={sub.id} id={`sub-row-${sub.id}`}>
                                <div className="cur-info">
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                                    <Badge variant="default">{itemIdx + 1}.{subIdx + 1}</Badge>
                                    <input
                                      type="text"
                                      value={sub.title}
                                      onChange={(e) => {
                                        const newTitle = e.target.value;
                                        setModules(prev => prev.map((m, mi) => mi !== activeModule ? m : {
                                          ...m,
                                          items: m.items.map((it, ii) => ii !== itemIdx ? it : {
                                            ...it,
                                            subItems: it.subItems.map((s, si) => si === subIdx ? { ...s, title: newTitle } : s)
                                          })
                                        }));
                                      }}
                                      disabled={isReadOnly}
                                      style={{
                                        background: 'transparent',
                                        border: isReadOnly ? 'none' : '1px dashed var(--border-strong)',
                                        padding: '2px 6px',
                                        fontSize: '13px',
                                        color: 'inherit',
                                        outline: 'none',
                                        flex: 1,
                                      }}
                                    />
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'space-between' }}>
                                    {/* Max XP input */}
                                    <div className="xp-input-group">
                                      <span className="xp-input-label">⚡ Max XP</span>
                                      <input
                                        type="number"
                                        min="0"
                                        max="9999"
                                        value={sub.maxXp ?? 100}
                                        onChange={(e) => {
                                          const val = Math.max(0, parseInt(e.target.value) || 0);
                                          setModules(prev => prev.map((m, mi) => mi !== activeModule ? m : {
                                            ...m,
                                            items: m.items.map((it, ii) => ii !== itemIdx ? it : {
                                              ...it,
                                              subItems: it.subItems.map((s, si) => si === subIdx ? { ...s, maxXp: val } : s)
                                            })
                                          }));
                                        }}
                                        disabled={isReadOnly}
                                        className="xp-input"
                                        id={`maxXp-sub-${sub.id}`}
                                        title="Maximum XP learners can earn from this sub-chapter"
                                      />
                                    </div>
                                    {!isReadOnly && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        style={{ color: 'var(--error)', paddingRight: 0 }}
                                        id={`delete-sub-${sub.id}`}
                                        onClick={() => deleteSubItem(activeModule, itemIdx, subIdx)}
                                      >Delete</Button>
                                    )}
                                  </div>
                                </div>
                                <UploadZone courseId={course.id} chapterId={sub.id} id={sub.id} isReadOnly={isReadOnly} />
                              </div>
                            ))}
                          </>
                        ) : (
                          /* Standalone chapter with its own upload */
                          <div className="chapter-upload-row has-upload" id={`chapter-row-${item.id}`}>
                            <div className="cur-info">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                                <Badge variant="default">Ch {itemIdx + 1}</Badge>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) => {
                                    const newTitle = e.target.value;
                                    setModules(prev => prev.map((m, mi) => mi !== activeModule ? m : {
                                      ...m,
                                      items: m.items.map((it, ii) => ii === itemIdx ? { ...it, title: newTitle } : it)
                                    }));
                                  }}
                                  disabled={isReadOnly}
                                  style={{
                                    background: 'transparent',
                                    border: isReadOnly ? 'none' : '1px dashed var(--border-strong)',
                                    padding: '2px 6px',
                                    fontSize: '13px',
                                    color: 'inherit',
                                    outline: 'none',
                                    flex: 1,
                                  }}
                                />
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'space-between' }}>
                                {/* Max XP input */}
                                {!(item.subItems && item.subItems.length > 0) && (
                                  <div className="xp-input-group">
                                    <span className="xp-input-label">⚡ Max XP</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="9999"
                                      value={item.maxXp ?? 100}
                                      onChange={(e) => {
                                        const val = Math.max(0, parseInt(e.target.value) || 0);
                                        setModules(prev => prev.map((m, mi) => mi !== activeModule ? m : {
                                          ...m,
                                          items: m.items.map((it, ii) => ii === itemIdx ? { ...it, maxXp: val } : it)
                                        }));
                                      }}
                                      disabled={isReadOnly}
                                      className="xp-input"
                                      id={`maxXp-chapter-${item.id}`}
                                      title="Maximum XP learners can earn from this chapter"
                                    />
                                  </div>
                                )}
                                {!isReadOnly && (
                                  <div className="cur-actions">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      id={`add-sub-${item.id}`}
                                      onClick={() => addSubChapter(activeModule, itemIdx)}
                                    >+ Sub-chapter</Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      style={{ color: 'var(--error)' }}
                                      id={`delete-chapter-${item.id}`}
                                      onClick={() => deleteItem(activeModule, itemIdx)}
                                    >Delete</Button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <UploadZone courseId={course.id} chapterId={item.id} id={item.id} isReadOnly={isReadOnly} />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {!isReadOnly && modules.length > 0 && (
                <Button variant="outline" fullWidth style={{ marginTop: '16px' }} id="add-module-btn" onClick={addModule}>
                  + Add New Module
                </Button>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
