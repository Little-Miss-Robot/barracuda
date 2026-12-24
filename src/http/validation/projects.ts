import { z } from 'zod';
import { projectSettings } from '@/http/validation/settings';
import { url, urlError } from '@/http/validation/url';

export const createProjectBody = z.object({ url, ...projectSettings }, { error: urlError });
export const updateProjectBody = z.object(projectSettings, { error: 'Choose project settings to update.' });
