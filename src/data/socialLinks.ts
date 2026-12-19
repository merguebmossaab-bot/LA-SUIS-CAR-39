import type { SocialLinks } from '../types/vehicle';

/**
 * Single centralized config for La Suisse Automobiles social accounts.
 * Owner can update URLs directly here or inside Admin Panel -> Social Settings.
 */
export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  facebook: 'https://www.facebook.com/lasuisseautomobiles',
  instagram: 'https://www.instagram.com/lasuisseautomobiles',
  tiktok: 'https://www.tiktok.com/@lasuisseautomobiles',
  youtube: 'https://www.youtube.com/@lasuisseautomobiles',
};

export type VideoPlatform = 'YouTube' | 'TikTok' | 'Instagram' | 'Facebook';

export function detectVideoPlatform(url?: string): VideoPlatform | null {
  if (!url) return null;
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'YouTube';
  }
  if (lower.includes('tiktok.com')) {
    return 'TikTok';
  }
  if (lower.includes('instagram.com')) {
    return 'Instagram';
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    return 'Facebook';
  }
  return null;
}
