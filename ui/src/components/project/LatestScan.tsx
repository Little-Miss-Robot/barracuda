import { Anchor, Box, Group, Paper, Progress, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import RunThumbnail, { getPreview } from '@/ui/components/entities/RunThumbnail';
import { hasErrors } from '@/ui/components/project/overview';
import { activityLabel, changeCount, formatChangeCount, formatTime, isActive, label, progressOf } from '@/ui/format';
import type { ListedRun } from '@/ui/types';

function resultTitle({ run, approved }: ListedRun) {
    if (isActive(run.status)) {
        return activityLabel(run) ?? label(run.status);
    }

    if (run.status === 'failed') {
        return 'Scan failed';
    }

    if (run.status === 'cancelled') {
        return 'Scan cancelled';
    }

    if (hasErrors(run)) {
        return 'Scan finished with issues';
    }

    if (approved) {
        return 'Approved baseline';
    }

    const changes = changeCount(run);

    if (changes === null) {
        return 'Ready for baseline review';
    }

    return changes ? formatChangeCount(changes) : 'No visual changes';
}

export function LatestScan({ latest }: { latest?: ListedRun }) {
    if (!latest) {
        return (
            <Paper withBorder p="xl">
                <Stack gap="xs" h="100%" justify="center">
                    <Title order={2} size="h3">No scans yet</Title>

                    <Text c="dimmed" size="sm">
                        Start a scan, then review the screenshots and approve your first baseline.
                    </Text>
                </Stack>
            </Paper>
        );
    }

    const { run } = latest;
    const path = '/runs/' + run.id;
    const active = isActive(run.status);
    const preview = getPreview(run);
    const pages = run.urls.length;

    return (
        <Paper withBorder p="lg">
            <Group h="100%" gap="lg">
                {preview && (
                    <Box
                        component={Link}
                        to={path}
                        aria-label="Open latest screenshots"
                        style={{ flex: '1 1 220px', minWidth: 0, borderRadius: 8, overflow: 'hidden' }}
                    >
                        <RunThumbnail run={run} />
                    </Box>
                )}

                <Stack gap="xs" style={{ flex: '1 1 210px', minWidth: 0 }}>
                    <Text c="dimmed" size="sm">Latest scan</Text>

                    <Title order={2} size="h3">{resultTitle(latest)}</Title>

                    <Text size="sm" c="dimmed">
                        {formatTime(run.createdAt)}

                        {pages > 0 && ' · ' + pages + (pages === 1 ? ' page' : ' pages')}
                    </Text>

                    {active ? (
                        <Progress value={progressOf(run)} aria-label="Scan progress" animated />
                    ) : (
                        <Anchor
                            component={Link}
                            to={path}
                            size="sm"
                            fw={600}
                            w="fit-content"
                        >
                            {hasErrors(run) ? 'View issues →' : 'Open scan →'}
                        </Anchor>
                    )}
                </Stack>
            </Group>
        </Paper>
    );
}
