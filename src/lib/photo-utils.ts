import type { Photo } from '@/lib/photo-store';
import type { Entry } from '@/lib/weight-store';

/**
 * The weight to show for a photo: the one logged with it, otherwise the latest weigh-in on or
 * before the photo's date. Null when neither exists.
 */
export function weightForPhoto(photo: Photo, entries: Entry[]): number | null {
  if (photo.kg != null) return photo.kg;
  const before = entries.filter((e) => e.date <= photo.date);
  return before.length ? before[before.length - 1].kg : null;
}
