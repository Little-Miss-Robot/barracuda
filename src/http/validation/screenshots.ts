import { z } from 'zod';
import { isDimension } from '@/utils/projects';

const dimension = z.string().transform(Number).refine(isDimension);

export const screenshotQuery = z.object({
    width: dimension,
    height: dimension,
});
