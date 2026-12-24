import { type IdentifiersDependencies, type ServiceProvider } from '@littlemissrobot/highfive';
import type { InfrastructureDependencies } from '@/dependencies/infrastructure';
import type { StorageDependencies } from '@/dependencies/storage';
import Screenshotter from '@/core/Screenshotter';
import { BrowserManager } from '@/core/BrowserManager';
import { LinkExtractor } from '@/core/crawling/LinkExtractor';
import { PageCrawler } from '@/core/crawling/PageCrawler';
import { SitemapCrawler } from '@/core/crawling/SitemapCrawler';
import { UrlDiscoveryService } from '@/services/UrlDiscoveryService';
import { RunJobManager } from '@/jobs/RunJobManager';
import { VisRegTester } from '@/core/VisRegTester';
import { RunComparer } from '@/core/RunComparer';
import { PixelImageComparator } from '@/core/PixelImageComparator';
import { RunEvents } from '@/core/RunEvents';
import { RunExecutor } from '@/core/RunExecutor';

export type CoreDependencies = {
    imageComparer: () => PixelImageComparator;
    browserManager: () => BrowserManager;
    linkExtractor: () => LinkExtractor;
    pageCrawler: () => PageCrawler;
    sitemapCrawler: () => SitemapCrawler;
    urlDiscoveryService: () => UrlDiscoveryService;
    runComparer: () => RunComparer;
    runEvents: () => RunEvents;
    runExecutor: () => RunExecutor;
    screenshotter: () => Screenshotter;
    runJobs: () => RunJobManager;
    tester: () => VisRegTester;
};

type Requirements = InfrastructureDependencies & StorageDependencies & Pick<IdentifiersDependencies, 'idGenerator'>;

export const coreProvider: ServiceProvider<CoreDependencies, Requirements> = {
    register(container) {
        container.singleton('imageComparer', () => {
            return new PixelImageComparator();
        });

        container.singleton('browserManager', () => {
            return new BrowserManager();
        });

        container.singleton('linkExtractor', () => {
            return new LinkExtractor();
        });

        container.singleton('pageCrawler', () => {
            return new PageCrawler(container.make('browserManager'), container.make('linkExtractor'));
        });

        container.singleton('sitemapCrawler', () => {
            return new SitemapCrawler();
        });

        container.singleton('urlDiscoveryService', () => {
            return new UrlDiscoveryService(container.make('pageCrawler'), container.make('sitemapCrawler'));
        });

        container.singleton('runComparer', () => {
            return new RunComparer(
                container.make('filesystem'),
                container.make('runRepository'),
                container.make('imageComparer'),
                container.make('logger'),
            );
        });

        container.singleton('runEvents', () => {
            return new RunEvents(container.make('runRepository'));
        });

        container.bind('screenshotter', () => {
            return new Screenshotter(
                container.make('browserManager'),
                container.make('filesystem'),
                container.make('logger'),
            );
        });

        container.singleton('runJobs', () => {
            return new RunJobManager();
        });

        container.singleton('runExecutor', () => {
            return new RunExecutor(
                container.make('runRepository'),
                container.make('projects'),
                container.make('urlIdGenerator'),
                container.make('urlDiscoveryService'),
                container.make('screenshotter'),
                container.make('runComparer'),
                container.make('runEvents'),
            );
        });

        container.singleton('tester', () => {
            return new VisRegTester(
                container.make('idGenerator'),
                container.make('urlIdGenerator'),
                container.make('runRepository'),
                container.make('projects'),
                container.make('runExecutor'),
                container.make('runComparer'),
                container.make('runJobs'),
                container.make('runEvents'),
            );
        });
    },
};
