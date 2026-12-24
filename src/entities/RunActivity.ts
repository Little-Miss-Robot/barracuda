export type RunActivity = {
    step: 'scraping' | 'capturing' | 'comparing'
    startedAt?: string
    done?: number
    total?: number
};
