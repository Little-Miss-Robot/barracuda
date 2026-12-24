import { z } from 'zod';

// Keep URL, scan and resolution business rules in the existing domain readers.
export const projectSettings = {
    name: z.string({ error: 'Enter a project name.' }).optional(),
    scan: z.record(z.string(), z.unknown(), { error: 'Invalid scan settings.' }).optional(),
    resolutions: z.array(z.unknown(), { error: 'Choose at least one resolution.' }).optional(),
    extraUrls: z.array(z.unknown(), { error: 'Extra URLs must be a list.' }).optional(),
    screenshotScript: z.string({ error: 'The screenshot script must be text.' }).optional(),
};
