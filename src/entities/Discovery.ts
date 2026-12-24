import type { ScanSettings } from '@/entities/Scan';

export type CrawlProgress = (completed: number, total: number) => void;

export interface CrawlRequest {
    startUrl: string;
    scan: ScanSettings;
    onProgress?: CrawlProgress;
    readySelector?: string;
}

export interface DiscoveryRequest extends CrawlRequest {
    extraUrls: string[];
    baselineUrls?: string[];
}

export interface CrawlFailure {
    url: string;
    message: string;
}

export interface CrawlResult {
    urls: string[];
    failures: CrawlFailure[];
    pending: string[];
}

export interface LinkExtractionResult {
    links: string[];
    failure?: CrawlFailure;
}
