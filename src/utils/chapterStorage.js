import { supabase } from './supabase';

export function buildChapterStorageKey(courseId, chapterId) {
  return `courses/${courseId}/chapters/${chapterId}.html`;
}

export function hasChapterContent(entry) {
  if (!entry) return false;
  return !!(entry.storageKey || entry.html);
}

async function chapterStorageRequest(payload) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('You must be logged in to upload or manage chapter HTML.');
  }

  let result;
  try {
    result = await supabase.functions.invoke('chapter-storage', {
      body: payload,
    });
  } catch (e) {
    console.error('invoke threw:', e);
    throw new Error(`Edge Function call failed: ${e.message}`, { cause: e });
  }

  const { data, error } = result;

  if (error) {
    let errorMessage = '(no body)';
    if (error.context instanceof Response) {
      try {
        const errJson = await error.context.clone().json();
        errorMessage = errJson.error || JSON.stringify(errJson);
      } catch (jsonErr) {
        console.warn('Failed to parse error response as JSON:', jsonErr);
        try {
          errorMessage = await error.context.clone().text();
        } catch (textErr) {
          console.warn('Failed to parse error response as text:', textErr);
          errorMessage = 'Failed to parse response body';
        }
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    const status = error.status ?? error.context?.status ?? '?';
    console.error(`Edge Function returned ${status}: ${errorMessage}`);
    throw new Error(`Edge Function error (${status}): ${errorMessage}`);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function uploadChapterHtml(courseId, chapterId, file) {
  const html = await file.text();
  const { storageKey, etag, size } = await chapterStorageRequest({
    action: 'upload',
    courseId,
    chapterId,
    html,
    contentType: file.type || 'text/html',
  });

  return { storageKey, etag, size: size ?? html.length };
}

export async function fetchChapterHtml(courseId, storageKey) {
  const { html } = await chapterStorageRequest({
    action: 'download',
    courseId,
    storageKey,
  });

  return html;
}

export async function deleteChapterObject(courseId, storageKey) {
  await chapterStorageRequest({
    action: 'delete',
    courseId,
    storageKey,
  });
}

export async function deleteCourseChapterObjects(courseId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Must be logged in to delete course chapter files');
  }
  await chapterStorageRequest({
    action: 'delete-course',
    courseId,
  });
}

/**
 * Strip inline html/signature before persisting metadata to Postgres.
 */
export function sanitizeLearningContentForDb(learningContent) {
  const out = {};
  for (const [chapterId, entry] of Object.entries(learningContent || {})) {
    if (!entry) continue;
    if (entry.storageKey) {
      const meta = { ...entry };
      delete meta.html;
      delete meta.signature;
      out[chapterId] = meta;
    } else {
      out[chapterId] = entry;
    }
  }
  return out;
}
