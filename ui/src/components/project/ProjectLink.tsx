import { Anchor } from '@mantine/core';
import { ArrowUpRightIcon } from '@phosphor-icons/react';

export function ProjectLink({ url }: { url: string }) {
    return (
        <Anchor
            href={url}
            target="_blank"
            rel="noreferrer"
            size="sm"
            c="dimmed"
            w="fit-content"
            maw="100%"
        >
            {url}

            <ArrowUpRightIcon style={{ marginLeft: 4, verticalAlign: 'middle' }} />
        </Anchor>
    );
}
