import { z } from 'zod';
import { isDimension } from '@/utils/projects';

const urlError = 'Enter a valid HTTP or HTTPS URL.';
const url = z.string({ error: urlError }).trim();

// Keep URL, scan and resolution business rules in the existing domain readers.
const settings = {
    name: z.string({ error: 'Enter a project name.' }).optional(),
    scan: z.record(z.string(), z.unknown(), { error: 'Invalid scan settings.' }).optional(),
    resolutions: z.array(z.unknown(), { error: 'Choose at least one resolution.' }).optional(),
    extraUrls: z.array(z.unknown(), { error: 'Extra URLs must be a list.' }).optional(),
    screenshotScript: z.string({ error: 'The screenshot script must be text.' }).optional(),
};

export const createProjectBody = z.object({ url, ...settings }, { error: urlError });
export const updateProjectBody = z.object(settings, { error: 'Choose project settings to update.' });
export const createRunBody = z.object({ url }, { error: urlError });

const dimension = z.string().transform(Number).refine(isDimension);

export const screenshotQuery = z.object({
    width: dimension,
    height: dimension,
});

