export interface ParsedVideo {
  originalUrl: string;
  type: 'direct' | 'youtube' | 'vimeo' | 'gdrive' | 'iframe';
  embedUrl?: string;
  directUrl?: string;
  videoId?: string;
}

/**
 * Parses and transforms video links (YouTube, Vimeo, Google Drive, Dropbox, MP4/WebM direct links)
 * into playable stream/embed URLs for standard web video players and iframes.
 */
export function parseVideoSource(rawUrl: string): ParsedVideo {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { originalUrl: '', type: 'direct', directUrl: '' };
  }

  const trimmed = rawUrl.trim();

  // 1. YouTube URLs (watch, shorts, embed, youtu.be, m.youtube)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    return {
      originalUrl: trimmed,
      type: 'youtube',
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1`,
    };
  }

  // 2. Vimeo URLs
  const vimeoMatch = trimmed.match(
    /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/\d+\/video\/|video\/|)(\d+))/i
  );
  if (vimeoMatch && vimeoMatch[1]) {
    const videoId = vimeoMatch[1];
    return {
      originalUrl: trimmed,
      type: 'vimeo',
      videoId,
      embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1&title=0&byline=0`,
    };
  }

  // 3. Google Drive video view links
  const gdriveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    trimmed.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i);
  if (gdriveMatch && gdriveMatch[1]) {
    const fileId = gdriveMatch[1];
    return {
      originalUrl: trimmed,
      type: 'gdrive',
      videoId: fileId,
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    };
  }

  // 4. Dropbox video links
  if (trimmed.includes('dropbox.com')) {
    let directUrl = trimmed
      .replace('dl=0', 'dl=1')
      .replace('www.dropbox.com', 'dl.dropboxusercontent.com');
    if (!directUrl.includes('dl=1') && !directUrl.includes('raw=1')) {
      directUrl += (directUrl.includes('?') ? '&' : '?') + 'raw=1';
    }
    return {
      originalUrl: trimmed,
      type: 'direct',
      directUrl,
    };
  }

  // 5. Existing embed iframe URL (e.g. if user pastes embed code or iframe link)
  if (trimmed.includes('/embed/') || trimmed.includes('/preview')) {
    return {
      originalUrl: trimmed,
      type: 'iframe',
      embedUrl: trimmed,
    };
  }

  // 6. Direct MP4/WebM/MOV/Blob URL
  return {
    originalUrl: trimmed,
    type: 'direct',
    directUrl: trimmed,
  };
}
