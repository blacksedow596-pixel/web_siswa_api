const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const BASE_URL = `${API_URL}/api`;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(`Tidak bisa terhubung ke API (${API_URL}). Pastikan API sudah berjalan.`);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(payload?.pesan || `Permintaan gagal (${response.status})`, response.status);
  }
  return payload?.data;
}

const TOKEN_STORAGE_KEY = 'dolan_student_token';
const CREDENTIALS_STORAGE_KEY = 'dolan_student_credentials';

export const CLASS_CODE_OPTIONS = [
  { code: 'KLS-7Q2', label: 'XI IPA 2 (KLS-7Q2)' },
  { code: 'KLS-4M8', label: 'X IPA 1 (KLS-4M8)' },
  { code: 'KLS-9Z3', label: 'XII IPA 1 (KLS-9Z3)' },
];

export function getStoredStudentToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function getSavedStudentCredentials() {
  try {
    const raw = localStorage.getItem(CREDENTIALS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        code: String(parsed?.code || '').trim(),
        nis: String(parsed?.nis || '').trim(),
      };
    }
  } catch {
    // Abaikan storage yang tidak valid.
  }
  return {
    code: '',
    nis: '',
  };
}

export function clearStudentSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export async function loginStudent({
  code,
  nis,
  forceRefresh = false,
} = {}) {
  const targetCode = String(code || '').trim().toUpperCase();
  const targetNis = String(nis || '').trim();

  const saved = forceRefresh ? null : getStoredStudentToken();
  if (forceRefresh) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  if (saved && !targetCode && !targetNis) {
    try {
      const home = await getStudentHome(saved);
      return { token: saved, siswa: home?.siswa || null };
    } catch (error) {
      if (error.status !== 401) throw error;
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  if (!targetCode || !targetNis) {
    throw new ApiError('Kode kelas dan NIS wajib diisi.', 401);
  }

  let data;
  try {
    data = await request('/mobile/masuk', {
      method: 'POST',
      body: { kodeKelas: targetCode, nis: targetNis },
    });
  } catch (error) {
    if (error.status === 401 || error.status === 404) {
      throw new ApiError(
        error.message && !error.message.startsWith('Permintaan gagal')
          ? error.message
          : 'Kode kelas atau NIS tidak cocok. Pastikan NIS sudah terdaftar di kelas tersebut.',
        error.status
      );
    }
    throw error;
  }

  localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
  localStorage.setItem(
    CREDENTIALS_STORAGE_KEY,
    JSON.stringify({ code: targetCode, nis: targetNis })
  );
  return data;
}

export async function switchStudentAccount({ code, nis }) {
  const targetCode = String(code || '').trim();
  const targetNis = String(nis || '').trim();
  if (!targetCode || !targetNis) {
    throw new ApiError('Kode kelas dan NIS wajib diisi.', 400);
  }

  let data;
  try {
    data = await request('/mobile/masuk', {
      method: 'POST',
      body: { kodeKelas: targetCode, nis: targetNis },
    });
  } catch (error) {
    if (error.status === 401 || error.status === 404) {
      throw new ApiError(
        error.message && !error.message.startsWith('Permintaan gagal')
          ? error.message
          : 'Kode kelas atau NIS tidak cocok. Kamu tidak bisa masuk ke kelas yang bukan kelasmu.',
        error.status
      );
    }
    throw error;
  }

  localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
  localStorage.setItem(
    CREDENTIALS_STORAGE_KEY,
    JSON.stringify({ code: targetCode, nis: targetNis })
  );
  return data;
}

export function getStudentHome(token) {
  return request('/mobile/beranda', { token });
}

export function getStudentRanking(token, period = 'minggu') {
  return request(`/mobile/peringkat?periode=${encodeURIComponent(period)}`, { token });
}

export async function joinArenaSession(token, roomCode) {
  const requestStartedAt = Date.now();
  const data = await request('/mobile/sesi/gabung', {
    method: 'POST',
    body: { kodeRoom: roomCode },
    token,
  });
  const serverNowMs = Number(data.serverNowMs);
  const serverOffsetMs = Number.isFinite(serverNowMs)
    ? serverNowMs - (requestStartedAt + Date.now()) / 2
    : 0;
  return {
    ...data,
    progres: data.progres
      ? { ...data.progres, serverOffsetMs }
      : data.progres,
  };
}

export function submitArenaSessionAnswer(token, sessionId, data) {
  return request(`/mobile/sesi/${encodeURIComponent(sessionId)}/jawab`, {
    method: 'POST',
    body: data,
    token,
  });
}

export async function getArenaSessionProgress(token, sessionId) {
  const requestStartedAt = Date.now();
  const data = await request(`/mobile/sesi/${encodeURIComponent(sessionId)}/progres`, { token });
  const serverNowMs = Number(data.serverNowMs);
  return {
    ...data,
    serverOffsetMs: Number.isFinite(serverNowMs)
      ? serverNowMs - (requestStartedAt + Date.now()) / 2
      : 0,
  };
}

export function listExercises(token) {
  return request('/mobile/latihan', { token });
}

export function startExercise(token, exerciseId) {
  return request(`/mobile/latihan/${exerciseId}/mulai`, { method: 'POST', token });
}

export function submitExerciseAnswer(token, attemptId, data) {
  return request(`/mobile/latihan/percobaan/${attemptId}/jawab`, {
    method: 'POST',
    body: data,
    token,
  });
}

export function getExerciseResult(token, attemptId) {
  return request(`/mobile/latihan/percobaan/${attemptId}/hasil`, { token });
}
