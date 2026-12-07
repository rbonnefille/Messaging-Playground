import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { features } from '../config/features.js';
import { getBrands, type BrandOption } from './zendeskApi.js';

interface BrandSnapshot {
    brands: BrandOption[];
    stale: boolean;
}

const cacheDirectory = process.env.ZENDESK_BRANDS_CACHE_DIR?.trim() ||
    fileURLToPath(new URL('../.cache/brands/', import.meta.url));
let startupSnapshot: Promise<BrandSnapshot | null> | undefined;

function isBrandOption(value: unknown): value is BrandOption {
    return typeof value === 'object' && value !== null &&
        'id' in value && typeof value.id === 'string' && value.id.length > 0 &&
        'name' in value && typeof value.name === 'string';
}

async function readSnapshot(path: string): Promise<BrandSnapshot | null> {
    try {
        const brands: unknown = JSON.parse(await readFile(path, 'utf8'));
        if (!Array.isArray(brands) || !brands.every(isBrandOption)) {
            throw new Error('Invalid brand cache data');
        }
        return { brands, stale: true };
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.warn('Could not read the Zendesk brand cache.', error.message);
        }
        return null;
    }
}

async function saveSnapshot(path: string, brands: BrandOption[]): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    const tempPath = `${path}.${randomUUID()}.tmp`;
    try {
        await writeFile(tempPath, JSON.stringify(brands) + '\n', { flag: 'wx', mode: 0o600 });
        await rename(tempPath, path);
    } finally {
        await rm(tempPath, { force: true }).catch(() => undefined);
    }
}

async function refreshSnapshot(): Promise<BrandSnapshot | null> {
    const instance = process.env.ZENDESK_SUBDOMAIN?.trim().toLowerCase();
    if (!instance || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(instance)) {
        return null;
    }
    const path = join(cacheDirectory, `${instance}.json`);

    if (features.zendeskApis) {
        try {
            const brands = await getBrands(instance);
            await saveSnapshot(path, brands).catch(error => {
                console.warn('Could not save the Zendesk brand cache.', error.message);
            });
            return { brands, stale: false };
        } catch (error) {
            console.warn('Could not refresh Zendesk brands.', error.message);
        }
    }

    return readSnapshot(path);
}

export function getBrandSnapshot(): Promise<BrandSnapshot | null> {
    return startupSnapshot ??= refreshSnapshot();
}
