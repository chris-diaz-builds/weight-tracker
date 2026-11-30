import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Alert, Linking } from 'react-native';

/**
 * A progress photo. The image lives in the app's document folder; only its file name is stored
 * here, because the absolute path of that folder can change between app installs and updates.
 * `kg` is the weight logged with the photo, when there was one.
 */
export type Photo = { id: string; date: string; file: string; kg: number | null };

/** A photo that has been picked or taken but not saved yet. */
export type PickedPhoto = { uri: string; date: string; width: number };

const KEY = 'weight-tracker:photos:v1';
const MAX_WIDTH = 1600;

const photosDir = () => new Directory(Paths.document, 'photos');

/** The local file URI to hand to an <Image>. */
export const photoUri = (photo: Photo) => new File(photosDir(), photo.file).uri;

/** EXIF dates look like "2024:05:17 08:30:12" and carry no time zone. */
function parseExifDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const m = value.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return Number.isNaN(d.getTime()) || d.getTime() > Date.now() ? null : d.toISOString();
}

/**
 * Opens the camera or the photo library. Returns null when the user cancels or permission is
 * denied (after telling them how to fix that). Library photos keep the date they were taken so
 * older progress shots land in the right place on the timeline.
 */
export async function pickPhoto(source: 'camera' | 'library'): Promise<PickedPhoto | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera access needed', 'Allow camera access in Settings to take progress photos.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return null;
    }
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    exif: source === 'library',
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const date = (source === 'library' && parseExifDate(asset.exif?.DateTimeOriginal)) || new Date().toISOString();
  return { uri: asset.uri, date, width: asset.width };
}

type PhotoContextValue = {
  ready: boolean;
  /** Sorted oldest to newest. */
  photos: Photo[];
  addPhoto: (picked: PickedPhoto, kg: number | null) => Promise<void>;
  removePhoto: (id: string) => void;
  clearPhotos: () => void;
};

const PhotoContext = createContext<PhotoContextValue | null>(null);

function deleteFile(name: string) {
  try {
    const file = new File(photosDir(), name);
    if (file.exists) file.delete();
  } catch {
    // A file that's already gone is the outcome we wanted.
  }
}

export function PhotoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Photo[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  const photos = useMemo(() => [...state].sort((a, b) => a.date.localeCompare(b.date)), [state]);

  const addPhoto = useCallback(async (picked: PickedPhoto, kg: number | null) => {
    // Downscale and compress so a year of photos doesn't eat the user's storage.
    const ctx = ImageManipulator.manipulate(picked.uri);
    if (picked.width > MAX_WIDTH) ctx.resize({ width: MAX_WIDTH });
    const rendered = await ctx.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });

    const id = String(Date.now());
    const file = `${id}.jpg`;
    photosDir().create({ intermediates: true, idempotent: true });
    await new File(saved.uri).move(new File(photosDir(), file));

    setState((s) => [...s, { id, date: picked.date, file, kg }]);
  }, []);

  const removePhoto = useCallback((id: string) => {
    setState((s) => {
      const gone = s.find((p) => p.id === id);
      if (gone) deleteFile(gone.file);
      return s.filter((p) => p.id !== id);
    });
  }, []);

  const clearPhotos = useCallback(() => {
    setState((s) => {
      s.forEach((p) => deleteFile(p.file));
      return [];
    });
  }, []);

  const value = useMemo(
    () => ({ ready, photos, addPhoto, removePhoto, clearPhotos }),
    [ready, photos, addPhoto, removePhoto, clearPhotos],
  );

  return <PhotoContext.Provider value={value}>{children}</PhotoContext.Provider>;
}

export function usePhotos() {
  const ctx = useContext(PhotoContext);
  if (!ctx) throw new Error('usePhotos must be used inside <PhotoProvider>');
  return ctx;
}
