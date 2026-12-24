import { ActionIcon, Group, Paper, Progress, Stack, Text, Title, Tooltip } from '@mantine/core';
import { FolderOpenIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { BaselineBadge } from '@/ui/components/entities/BaselineBadge';
import { RunStatusBadge } from '@/ui/components/entities/RunStatusBadge';
import { DeleteRunButton } from '@/ui/components/run/DeleteRunButton';
import { activityLabel, changeCount, formatChangeCount, formatTime, isActive, progressOf } from '@/ui/format';
import type { ListedRun, Run } from '@/ui/types';

import styles from '@/ui/components/clickable.module.css';

function summary(run: Run) {
    if (isActive(run.status)) {
        return activityLabel(run) ?? 'Waiting to start';
    }

    if (run.status !== 'complete') {
        return null;
    }

    const count = changeCount(run);

    return count === null ? 'No comparison' : formatChangeCount(count);
}

type Props = {
    title: string;
    items: ListedRun[];
    names?: Map<string, string>;
};

export function RunList({ title, items, names }: Props) {
    if (!items.length) {
        return null;
    }

    return (
        <Stack gap="sm">
            <Title order={2} size="h4">
                {title}
            </Title>

            {items.map((item) => {
                const { run, approved } = item;
                const active = isActive(run.status);
                const percent = progressOf(run);
                const pages = run.urls.length;
                const result = summary(run);
                const date = formatTime(run.createdAt);
                const name = names ? (names.get(run.urlId) ?? run.url) : date;

                return (
                    <Paper
                        key={run.id}
                        className={styles.card}
                        withBorder
                        p="md"
                    >
                        <Group gap="md" wrap="nowrap">
                            <Group gap="sm" flex={1} miw={0}>
                                <Stack gap={4} miw={0} style={{ flex: '1 1 240px' }}>
                                    <Link
                                        to={'/runs/' + run.id}
                                        className={styles.link}
                                        aria-label={'Open scan ' + name + (names ? ' ' + date : '')}
                                    >
                                        {name}
                                    </Link>

                                    <Text size="sm" c="dimmed">
                                        {names && date + ' · '}

                                        {pages + (pages === 1 ? ' page' : ' pages')}

                                        {run.timings && ' · ' + (run.timings.totalMs / 1000).toFixed(1) + ' s'}
                                    </Text>
                                </Stack>

                                <Stack gap={6} ml={{ base: 0, sm: 'auto' }} maw="100%">
                                    <Group gap="xs" justify="flex-end">
                                        <RunStatusBadge run={run} />

                                        {approved && <BaselineBadge />}

                                        {result && (
                                            <Text size="sm" fw={500}>
                                                {result}
                                            </Text>
                                        )}
                                    </Group>

                                    {active && (
                                        <Group wrap="nowrap" gap="xs">
                                            <Progress
                                                flex={1}
                                                value={percent}
                                                aria-label="Scan progress"
                                                animated
                                            />

                                            <Text size="xs">{percent + '%'}</Text>
                                        </Group>
                                    )}
                                </Stack>
                            </Group>

                            {names && (
                                <Tooltip label="Open project">
                                    <ActionIcon
                                        component={Link}
                                        to={'/projects/' + run.urlId}
                                        className={styles.action}
                                        size={38}
                                        variant="default"
                                        aria-label={'Open project ' + name}
                                    >
                                        <FolderOpenIcon size={20} />
                                    </ActionIcon>
                                </Tooltip>
                            )}

                            <DeleteRunButton item={item} />
                        </Group>
                    </Paper>
                );
            })}
        </Stack>
    );
}
