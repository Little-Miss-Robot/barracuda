import { z } from 'zod';

export const urlError = 'Enter a valid HTTP or HTTPS URL.';
export const url = z.string({ error: urlError }).trim();
