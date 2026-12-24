import { z } from 'zod';
import { scanPatchSchema } from '@/validation/scan';

export const projectSettings = {
    name: z.string({ error: 'Enter a project name.' }).optional(),
    scan: scanPatchSchema.optional(),
    resolutions: z.array(z.unknown(), { error: 'Choose at least one resolution.' }).optional(),
    extraUrls: z.array(z.unknown(), { error: 'Extra URLs must be a list.' }).optional(),
    screenshotScript: z.string({ error: 'The screenshot script must be text.' }).optional(),
};
