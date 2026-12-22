import { createHash } from 'node:crypto';
import type { Run } from '@/entities/Run';

export default class UrlIdGenerator {
    // Preserve existing filenames, but never let two parallel captures overwrite the same slug.
    public forPages(urls: string[], baseline?: Run): string[] {
        const previous = new Map(baseline?.urls.map((url, i) => [url, baseline.urlIds[i]]));
        const used = new Set(previous.values());
        const assigned = new Set<string>();
        return urls.map(url => {
            const slug = this.generate(url);
            let id = previous.get(url);
            if (!id || assigned.has(id)) {
                id = slug;
                if (used.has(id) || id.length > 200) {
                    const digest = createHash('sha256').update(url).digest('hex').slice(0, 16);
                    id = `${slug.slice(0, 180).replace(/-$/, '')}-${digest}`;
                    while (used.has(id)) id += '-2';
                }
            }
            used.add(id);
            assigned.add(id);
            return id;
        });
    }

    public generate(value: string) {
        const url = new URL(value);

        return `${url.hostname}${url.port ? `-${url.port}` : ''}${url.pathname}${url.search}`
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }
}