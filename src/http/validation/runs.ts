import { z } from 'zod';
import { url, urlError } from '@/http/validation/url';

export const createRunBody = z.object({ url }, { error: urlError });
