import { AspectRatio } from '@mantine/core';
import { imagePath } from '@/ui/format';
import type { Run } from '@/ui/types';

export default function RunThumbnail({ run }: { run: Run }) {
    const preview = run.captures?.find(item => item.status === 'captured')
        ?? run.comparisons.find(item => item.status !== 'removed' && item.status !== 'error');
    return (
        <AspectRatio ratio={1080 / 650}>
            {preview && (
                <img
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                    src={imagePath(run.id, preview.urlId, 'images', preview.resolution, true)}
                    alt=""
                    loading="lazy"
                />
            )}
        </AspectRatio>
    );
}
