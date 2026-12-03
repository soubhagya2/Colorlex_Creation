// Base backend URL: defaults to Render production URL when running on Vercel or in production
export const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.PROD ? 'https://colorlex-creation.onrender.com' : '')
).replace(/\/$/, '');

export const API_BASE_URL = BACKEND_URL ? `${BACKEND_URL}/api` : '/api';

export const getAuthToken = () =>
  localStorage.getItem('colorlex_token') || localStorage.getItem('colorlex_admin_token');

/**
 * Resolves static media and uploads to the live backend server
 */
export const getMediaUrl = (path) => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('/images/')
  ) {
    return path;
  }
  const base = BACKEND_URL || (import.meta.env.PROD ? 'https://colorlex-creation.onrender.com' : '');
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};

/**
 * Robust fetch wrapper handling token authentication, JSON parsing, and Render cold-start responses
 */
export const apiFetch = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url =
    endpoint.startsWith('http://') || endpoint.startsWith('https://')
      ? endpoint
      : `${API_BASE_URL}${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      headers
    });

    let data;
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      const preMatch = text.match(/<pre>([\s\S]*?)<\/pre>/i);
      const cleanText = preMatch ? preMatch[1].trim() : text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      data = { message: cleanText || `Request failed with status ${res.status}` };
    }

    if (!res.ok) {
      const error = new Error(data.message || `API request failed with status ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return data;
  } catch (err) {
    console.warn(`API Error on ${endpoint}:`, err.message);
    throw err;
  }
};

/**
 * Uploads one or more image files to Cloudinary via the protected admin upload endpoint,
 * falling back to single-file POST /api/upload if /api/upload/images is unavailable on an older deploy.
 */
export const uploadImagesToCloudinary = async (files, folder = 'products') => {
  const fileList = Array.isArray(files) ? files : Array.from(files || []);
  if (fileList.length === 0) {
    throw new Error('No image files selected');
  }

  const formData = new FormData();
  fileList.forEach((file) => formData.append('images', file));

  try {
    return await apiFetch(`/upload/images?folder=${encodeURIComponent(folder)}`, {
      method: 'POST',
      body: formData
    });
  } catch (err) {
    const isMissingRoute =
      err?.status === 404 || /cannot post \/api\/upload\/images/i.test(err?.message || '');
    if (!isMissingRoute) {
      throw err;
    }

    const uploaded = await Promise.all(
      fileList.map(async (file) => {
        const singleForm = new FormData();
        singleForm.append('file', file);
        const res = await apiFetch(`/upload?folder=${encodeURIComponent(folder)}`, {
          method: 'POST',
          body: singleForm
        });
        return res?.fileUrl || res?.url || '';
      })
    );

    const urls = uploaded.filter(Boolean);
    if (urls.length === 0) {
      throw new Error('Image upload succeeded without returning a file URL');
    }

    return {
      success: true,
      urls,
      fileUrl: urls[0]
    };
  }
};
