import { AspectRatio, Center } from '@mantine/core';
import { imagePath } from '@/ui/format';
import type { Run } from '@/ui/types';

export function getPreview(run: Run) {
    return run.captures?.find((item) => item.status === 'captured') ??
        run.comparisons.find((item) => item.status !== 'removed' && item.status !== 'error');
}

export default function RunThumbnail({ run }: { run?: Run }) {
    const preview = run && getPreview(run);

    return (
        <AspectRatio ratio={1080 / 650}>
            {preview && run ? (
                <img
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                    src={imagePath(run.id, preview.urlId, 'images', preview.resolution, true)}
                    alt=""
                    loading="lazy"
                />
            ) : (
                <Center bg="var(--mantine-color-default-hover)" c="dimmed">
                    No preview yet
                </Center>
            )}
        </AspectRatio>
    );
}
