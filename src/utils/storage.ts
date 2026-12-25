import { LibraryDocument, SchoolProfile } from '../types/curriculum';
import { DEFAULT_SCHOOL_PROFILE } from './defaults';

const SCHOOL_KEY = 'modulajar_school_profile_v1';
const LIBRARY_KEY = 'modulajar_library_v1';

export function loadSchoolProfile(): SchoolProfile {
  try {
    const raw = localStorage.getItem(SCHOOL_KEY);
    if (!raw) return { ...DEFAULT_SCHOOL_PROFILE };
    return { ...DEFAULT_SCHOOL_PROFILE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SCHOOL_PROFILE };
  }
}

export function saveSchoolProfile(profile: SchoolProfile): void {
  try {
    localStorage.setItem(SCHOOL_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadLibrary(): LibraryDocument[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLibrary(docs: LibraryDocument[]): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(docs));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertLibraryDoc(docs: LibraryDocument[], doc: LibraryDocument): LibraryDocument[] {
  const idx = docs.findIndex((d) => d.id === doc.id);
  const next =
    idx >= 0
      ? docs.map((d, i) => (i === idx ? { ...doc, updatedAt: new Date().toISOString() } : d))
      : [{ ...doc, updatedAt: new Date().toISOString() }, ...docs];
  saveLibrary(next);
  return next;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function optimizeLogoImage(file: File, maxSize = 360): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
