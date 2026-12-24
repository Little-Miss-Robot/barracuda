import { Anchor, Badge, Group, ScrollArea, Stack, Text } from '@mantine/core';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import { formatResolution, parsePageUrl } from '@/ui/format';
import type { Run } from '@/ui/types';

type Row = { url: string; message?: string; stage?: string };

function UrlList({ rows }: { rows: Row[] }) {
    return (
        <ScrollArea.Autosize mah={340} offsetScrollbars>
            <Stack gap={0}>
                {rows.map(({ url, stage, message }, index) => (
                    <Stack
                        key={url + index}
                        gap={4}
                        py="sm"
                        style={{ borderTop: '1px solid var(--mantine-color-default-border)', overflowWrap: 'anywhere' }}
                    >
                        <Group wrap="nowrap" gap="sm">
                            {stage ? (
                                <Badge variant="light" color="red">
                                    {stage}
                                </Badge>
                            ) : (
                                <Text c="dimmed" size="xs" ff="monospace">
                                    {String(index + 1).padStart(2, '0')}
                                </Text>
                            )}

                            {parsePageUrl(url) ? (
                                <Anchor
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer"
                                    size="sm"
                                    flex={1}
                                    miw={0}
                                >
                                    <Group justify="space-between" wrap="nowrap">
                                        <span>{url}</span>

                                        <ArrowUpRightIcon style={{ flexShrink: 0 }} />
                                    </Group>
                                </Anchor>
                            ) : (
                                <Text size="sm">{url}</Text>
                            )}
                        </Group>

                        {message && (
                            <Text size="sm" c="dimmed">
                                {message}
                            </Text>
                        )}
                    </Stack>
                ))}
            </Stack>
        </ScrollArea.Autosize>
    );
}

export function ScanIssues({ run }: { run: Run }) {
    const discovery = run.failures.map((item) => ({ ...item, stage: 'Discovery' }));
    const captures = (run.captures ?? [])
        .filter((item) => item.status === 'failed')
        .map((item) => ({
            ...item,
            stage: formatResolution(item.resolution),
        }));

    return <UrlList rows={[...discovery, ...captures]} />;
}

export function PendingUrls({ run }: { run: Run }) {
    return (
        <Stack gap="sm">
            <Text size="sm" c="dimmed">
                These pages were skipped because the scan reached its page limit.
            </Text>

            <UrlList rows={run.pending.map((url) => ({ url }))} />
        </Stack>
    );
}
