import { APP_INFO } from '../utils/constants';

const GITHUB_REPO = 'Hkhiem-GB/AnNote';
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=10`;
export const GITHUB_RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;

interface GitHubAsset {
  name: string;
  browser_download_url: string;
  size?: number;
}

interface GitHubRelease {
  tag_name: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  html_url: string;
  assets?: GitHubAsset[];
}

export type UpdateCheckResult =
  | { status: 'offline' }
  | {
      status: 'up-to-date';
      currentVersion: string;
      latestVersion: string;
    }
  | {
      status: 'update-available';
      currentVersion: string;
      latestVersion: string;
      releaseName: string;
      notes: string;
      downloadUrl: string;
      releaseUrl: string;
      publishedAt?: string;
    }
  | {
      status: 'error';
      message: string;
    };

function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

function parseSemverParts(version: string): number[] {
  const clean = normalizeVersion(version).split('-')[0] ?? '';
  return clean.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) ? n : 0;
  });
}

export function compareVersions(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const maxLen = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isDeviceOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (!isDeviceOnline()) {
    return { status: 'offline' };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8500);

  try {
    const response = await fetch(RELEASES_API_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 404) {
        return {
          status: 'up-to-date',
          currentVersion: APP_INFO.version,
          latestVersion: APP_INFO.version,
        };
      }
      return {
        status: 'error',
        message: `Máy chủ phản hồi mã ${response.status}. Vui lòng thử lại sau.`,
      };
    }

    const releases = (await response.json()) as GitHubRelease[];
    const published = releases.filter((item) => !item.draft && Boolean(item.tag_name));

    if (published.length === 0) {
      return {
        status: 'up-to-date',
        currentVersion: APP_INFO.version,
        latestVersion: APP_INFO.version,
      };
    }

    const sorted = [...published].sort((a, b) =>
      compareVersions(b.tag_name, a.tag_name)
    );
    const latest = sorted[0];
    const latestVersion = normalizeVersion(latest.tag_name);

    if (compareVersions(latestVersion, APP_INFO.version) <= 0) {
      return {
        status: 'up-to-date',
        currentVersion: APP_INFO.version,
        latestVersion,
      };
    }

    const apkAsset = latest.assets?.find((asset) =>
      asset.name.toLowerCase().endsWith('.apk')
    );

    return {
      status: 'update-available',
      currentVersion: APP_INFO.version,
      latestVersion,
      releaseName: latest.name?.trim() || `ĂnNote ${latestVersion}`,
      notes: latest.body?.trim() || '',
      downloadUrl: apkAsset?.browser_download_url ?? latest.html_url,
      releaseUrl: latest.html_url,
      publishedAt: latest.published_at,
    };
  } catch (err) {
    if (!isDeviceOnline() || err instanceof TypeError || (err instanceof DOMException && err.name === 'AbortError')) {
      return { status: 'offline' };
    }
    return {
      status: 'error',
      message: 'Không thể kiểm tra cập nhật lúc này.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function openUpdateDownload(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
