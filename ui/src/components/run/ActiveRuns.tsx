import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Anchor, Divider, Group, Progress, Stack, RingProgress, Text, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useListedRun } from '@/ui/hooks/queries/useListedRun';
import { activityLabel, isActive, label, progressOf, runHost } from '@/ui/format';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import type { ListedRun, Run } from '@/ui/types';

function ActiveRun({ run, compact }: { run: Run; compact: boolean }) {
    const client = useQueryClient();
    const id = run.id;
    // Only the navbar owns the polling interval. The detail page observes the same query.
    const { run: listed } = useListedRun(id, true);

    useEffect(() => {
        if (!listed) {
            return;
        }

        client.setQueryData<ListedRun[]>(['listedRuns'], (old) =>
            old?.map((item) => (item.run.id === id ? listed : item)));

        if (isActive(listed.run.status)) {
            return;
        }

        void client.invalidateQueries({ queryKey: ['listedRuns'] });
        const message = `${runHost(listed.run)} · ${label(listed.run.status)}`;

        if (
            document.hidden &&
            'Notification' in window &&
            Notification.permission === 'granted' &&
            localStorage.getItem('scanNotifications') === 'on'
        ) {
            const notification = new Notification('Barracuda', { body: message, tag: id });
            notification.onclick = () => window.focus();
        } else if (window.location.pathname !== '/runs/' + id) {
            notifications.show({ message: <Link to={'/runs/' + id}>{message}</Link> });
        }
    }, [client, id, listed]);

    const percent = progressOf(run);
    const title = `${runHost(run)} · ${activityLabel(run) ?? 'Queued'}`;

    if (!compact) {
        return (
            <Anchor component={Link} to={'/runs/' + id} title={title}>
                <Stack gap={4}>
                    <Group wrap="nowrap" gap="xs" justify="space-between">
                        <Text size="sm" truncate>
                            {runHost(run)}
                        </Text>

                        <Text size="xs">{percent + '%'}</Text>
                    </Group>

                    <Progress value={percent} />
                </Stack>
            </Anchor>
        );
    }

    return (
        <Tooltip label={title} position="right">
            <Link to={'/runs/' + id} aria-label={title} style={{ textDecoration: 'none' }}>
                <RingProgress
                    size={44}
                    thickness={4}
                    sections={[{ value: Math.max(4, percent), color: 'violet' }]}
                    label={
                        <Text size="xs" ta="center">
                            {percent + '%'}
                        </Text>
                    }
                />
            </Link>
        </Tooltip>
    );
}

export function ActiveRuns({ compact }: { compact: boolean }) {
    const { runs } = useListedRuns();
    const active = runs?.filter((item) => isActive(item.run.status));

    if (!active?.length) {
        return null;
    }

    return (
        <Stack gap="sm">
            <Divider />

            {!compact && (
                <Text
                    size="xs"
                    fw={600}
                    tt="uppercase"
                    c="dimmed"
                >
                    Active scans
                </Text>
            )}

            {active.map(({ run }) => (
                <ActiveRun key={run.id} run={run} compact={compact} />
            ))}
        </Stack>
    );
}
