import { Album, Photo, SiteCustomization } from '../types';
import { DEFAULT_ALBUMS, DEFAULT_PHOTOS, DEFAULT_SITE_CUSTOMIZATION } from '../data/initialData';

const STORAGE_KEYS = {
  CUSTOMIZATION: 'memories_site_customization_v1',
  PHOTOS: 'memories_photos_v1',
  ALBUMS: 'memories_albums_v1',
};

// --- IndexedDB for handling large user uploaded image files safely ---
const DB_NAME = 'MemoriesImageStoreDB';
const DB_VERSION = 1;
const STORE_NAME = 'uploaded_images';

function openImageDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function saveImageToIndexedDB(key: string, dataUrl: string): Promise<string> {
  try {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(dataUrl, key);
      req.onsuccess = () => resolve(key);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB save failed, falling back:', err);
    return dataUrl;
  }
}

export async function getImageFromIndexedDB(key: string): Promise<string | null> {
  try {
    const db = await openImageDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// --- Site Customization LocalStorage Helpers ---
export function getStoredCustomization(): SiteCustomization {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMIZATION);
    if (!raw) return DEFAULT_SITE_CUSTOMIZATION;
    return { ...DEFAULT_SITE_CUSTOMIZATION, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SITE_CUSTOMIZATION;
  }
}

export function saveStoredCustomization(customization: SiteCustomization): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOMIZATION, JSON.stringify(customization));
  } catch (err) {
    console.error('Failed to save customization:', err);
  }
}

// --- Photo LocalStorage Helpers ---
export function getStoredPhotos(): Photo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PHOTOS);
    if (!raw) return DEFAULT_PHOTOS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_PHOTOS;
  }
}

export function saveStoredPhotos(photos: Photo[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PHOTOS, JSON.stringify(photos));
  } catch (err) {
    console.error('Failed to save photos list:', err);
  }
}

// --- Album LocalStorage Helpers ---
export function getStoredAlbums(): Album[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ALBUMS);
    if (!raw) return DEFAULT_ALBUMS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_ALBUMS;
  }
}

export function saveStoredAlbums(albums: Album[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ALBUMS, JSON.stringify(albums));
  } catch (err) {
    console.error('Failed to save albums:', err);
  }
}

export function resetToDefaults(): { customization: SiteCustomization; photos: Photo[]; albums: Album[] } {
  localStorage.removeItem(STORAGE_KEYS.CUSTOMIZATION);
  localStorage.removeItem(STORAGE_KEYS.PHOTOS);
  localStorage.removeItem(STORAGE_KEYS.ALBUMS);
  return {
    customization: DEFAULT_SITE_CUSTOMIZATION,
    photos: DEFAULT_PHOTOS,
    albums: DEFAULT_ALBUMS,
  };
}
