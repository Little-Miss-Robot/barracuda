import { DOMParser, onWarningStopParsing } from '@xmldom/xmldom';

export interface SitemapDocument {
    root: 'urlset' | 'sitemapindex';
    locations: string[];
}

export function parseSitemap(xml: string): SitemapDocument {
    const parser = new DOMParser({ onError: onWarningStopParsing });
    
    let document;
    
    try {
        document = parser.parseFromString(xml, 'application/xml');
    } catch (cause) {
        throw new Error('Invalid sitemap XML.', { cause });
    }

    const element = document.documentElement;
    const root = element?.localName;
    
    if (!element || (root !== 'sitemapindex' && root !== 'urlset') || document.getElementsByTagName('parsererror').length) {
        throw new Error('Invalid sitemap XML.');
    }

    const locations: string[] = [];
    
    for (const item of Array.from(element.children)) {
        for (const child of Array.from(item.children)) {
            if (child.localName !== 'loc') {
                continue;
            } 
            
            const value = child.textContent?.trim();
            
            if (value) {
                locations.push(value); 
            }
        }
    }

    return { root, locations };
}
