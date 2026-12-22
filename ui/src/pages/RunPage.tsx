import { Button, Group, Tabs, Text } from '@mantine/core';
import { MouseEventHandler } from 'react';
import { useParams } from 'react-router-dom';
import { RunProgress } from '@/ui/components/run/RunProgress';
import { Comparisons } from '@/ui/components/comparisons/Comparisons';
import { PendingUrls, ScrapeFailures } from '@/ui/components/run/RunIssues';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useListedRun } from '@/ui/hooks/queries/useListedRun';
import Module from '@/ui/components/Module';
import { LoadingState } from '@/ui/components/Status';
import { RunStatusBadge } from '@/ui/components/entities/RunStatusBadge';
import { BaselineBadge } from '@/ui/components/entities/BaselineBadge';
import { formatTime } from '@/ui/format';
import { approveRun } from '@/ui/api';

export function RunPage() {
    const { runId = '' } = useParams();
    const { run } = useListedRun(runId);

    const timings = run?.run.timings;
    useWindowTitle(run?.run.id || '');

    const onApprove: MouseEventHandler<HTMLButtonElement> = async () => {
        await approveRun(runId);
    };

    return (
        <Module
            title={run?.run?.id || ''}
            crumbs={[
                { label: 'Dashboard', to: '/' },
                { label: 'Runs', to: '/runs' },
                { label: run?.run.id ?? '' },
            ]}
            actions={(run && run.run.status === 'complete' && !run.approved) && (
                <Button onClick={onApprove}>Approve as baseline</Button>
            )}
        >
            {!run ? (
                <LoadingState label="Loading run…" />
            ) : (
                <>
                    <Group gap="xs">
                        <RunStatusBadge run={run.run} />
                        {run.approved ? <BaselineBadge>Approved baseline</BaselineBadge> : null}
                        <Text component="time" dateTime={run.run.createdAt} size="sm" c="dimmed">
                            {formatTime(run.run.createdAt)}
                        </Text>
                    </Group>
                    <RunProgress run={run.run} latest={null} />
                    {run.run.error && <Text c="red">{run.run.error}</Text>}
                    {timings && (
                        <Group gap="md">
                            <Text size="sm" fw={600}>
                                {run.run.urls.length}
                                {' '}
                                pages ·
                                {' '}
                                {(timings.totalMs / 1000).toFixed(1)}
                                {' '}
                                s total
                            </Text>
                            <Text size="sm" c="dimmed">
                                Discovery (
                                {run.run.mode}
                                )
                                {' '}
                                {(timings.discoveryMs / 1000).toFixed(1)}
                                {' '}
                                s
                            </Text>
                            <Text size="sm" c="dimmed">
                                Screenshots
                                {' '}
                                {(timings.captureMs / 1000).toFixed(1)}
                                {' '}
                                s
                            </Text>
                            <Text size="sm" c="dimmed">
                                Comparison
                                {' '}
                                {(timings.comparisonMs / 1000).toFixed(1)}
                                {' '}
                                s
                            </Text>
                        </Group>
                    )}
                    <Tabs defaultValue="diffs">
                        <Tabs.List>
                            <Tabs.Tab value="diffs">
                                Diffs
                            </Tabs.Tab>
                            <Tabs.Tab value="failures">
                                Scrape failures
                            </Tabs.Tab>
                            <Tabs.Tab value="pending">
                                Pending urls
                            </Tabs.Tab>
                        </Tabs.List>

                        <Tabs.Panel value="diffs" py="lg">
                            <Comparisons run={run.run} />
                        </Tabs.Panel>

                        <Tabs.Panel value="failures" py="lg">
                            <ScrapeFailures run={run.run} />
                        </Tabs.Panel>

                        <Tabs.Panel value="pending" py="lg">
                            <PendingUrls run={run.run} />
                        </Tabs.Panel>
                    </Tabs>
                </>
            )}
        </Module>
    );
}
