import { Button, Group, Stack, Text, Badge, Accordion, Anchor } from '@mantine/core';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { RunProgress } from '@/ui/components/run/RunProgress';
import { Comparisons } from '@/ui/components/comparisons/Comparisons';
import { PendingUrls, ScanIssues } from '@/ui/components/run/RunIssues';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useListedRun } from '@/ui/hooks/queries/useListedRun';
import Module from '@/ui/components/Module';
import { ErrorAlert, LoadingState } from '@/ui/components/Status';
import { RunStatusBadge } from '@/ui/components/entities/RunStatusBadge';
import { BaselineBadge } from '@/ui/components/entities/BaselineBadge';
import { formatTime, isActive, runHost } from '@/ui/format';
import { approveRun, cancelRun, createRun, messageFrom, retryRun } from '@/ui/api';

function NotificationToggle() {
    const [enabled, setEnabled] = useState(localStorage.getItem('scanNotifications') === 'on');

    if (!('Notification' in window) || Notification.permission === 'denied') {
        return null;
    }

    return (
        <Button
            variant="subtle"
            onClick={async () => {
                const next = !enabled && await Notification.requestPermission() === 'granted';
                setEnabled(next);
                localStorage.setItem('scanNotifications', next ? 'on' : 'off');
            }}
        >
            {enabled ? 'Notifications on' : 'Notify when done'}
        </Button>
    );
}

export function RunPage() {
    const { runId = '' } = useParams();
    const { run: listed, error } = useListedRun(runId);
    const client = useQueryClient();
    const navigate = useNavigate();
    const [busy, setBusy] = useState('');
    const [failure, setFailure] = useState<string | null>(null);
    const run = listed?.run;
    const host = run ? runHost(run) : '';
    useWindowTitle(host ? host + ' · Run' : 'Run');

    if (error) {
        return <ErrorAlert message={messageFrom(error)} />;
    }

    if (!run) {
        return <LoadingState label="Loading run…" />;
    }

    const active = isActive(run.status);
    const timings = run.timings;
    const failed = run.captures?.filter(item => item.status === 'failed') ?? [];
    const issues = failed.length + run.failures.length;
    const actions = { cancel: cancelRun, retry: retryRun, approve: approveRun, start: () => createRun(run.url) };

    async function perform(action: keyof typeof actions) {
        setBusy(action);

        setFailure(null);

        try {
            const result = await actions[action](runId);

            client.setQueryData(['listedRun', result.run.id], result);

            void client.invalidateQueries({ queryKey: ['listedRuns'] });

            if (result.run.id !== runId) {
                navigate('/runs/' + result.run.id);
            }
        } catch (reason) {
            setFailure(messageFrom(reason));
        } finally {
            setBusy('');
        }
    }

    return (
        <Module
            title={host}
            parents={[{ label: 'Runs', to: '/runs' }]}
            current={runId.slice(0, 8)}
            subtitle={(
                <Anchor
                    component={Link}
                    to={'/projects/' + run.urlId}
                    size="sm"
                    c="dimmed"
                >
                    View project
                </Anchor>
            )}
            actions={active ? (
                <>
                    <NotificationToggle />

                    <Button
                        color="red"
                        variant="light"
                        loading={busy === 'cancel'}
                        onClick={() => perform('cancel')}
                    >
                        Cancel scan
                    </Button>
                </>
            ) : (
                <>
                    <Button
                        variant="default"
                        disabled={!!busy}
                        onClick={() => perform('start')}
                    >
                        New scan
                    </Button>

                    {!!issues && run.status !== 'cancelled' && (
                        <Button
                            variant="light"
                            disabled={!!busy}
                            onClick={() => perform('retry')}
                        >
                            Retry failed pages
                        </Button>
                    )}

                    {run.status === 'complete' && !listed.approved && (
                        <Button
                            disabled={!!busy}
                            onClick={() => perform('approve')}
                        >
                            Approve as baseline
                        </Button>
                    )}
                </>
            )}
        >
            <Stack gap="xs">
                <Group gap="sm">
                    <RunStatusBadge run={run} />

                    {listed.approved && <BaselineBadge>Approved baseline</BaselineBadge>}

                    <Text size="sm">{formatTime(run.createdAt)}</Text>

                    {run.mode && <Badge variant="outline" color="gray">{run.mode}</Badge>}

                    {run.retryOf && <Anchor size="sm" component={Link} to={'/runs/' + run.retryOf}>Original run</Anchor>}

                    {run.baselineRunId && run.baselineRunId !== run.id && (
                        <Anchor
                            size="sm"
                            component={Link}
                            to={'/runs/' + run.baselineRunId}
                        >
                            View baseline
                        </Anchor>
                    )}
                </Group>

                {timings && (
                    <Text
                        size="sm"
                        c="dimmed"
                    >
                        {`${run.urls.length} pages · ${(timings.totalMs / 1000).toFixed(1)} s total   ·   Discovery ${(timings.discoveryMs / 1000).toFixed(1)} s   ·   Capture ${(timings.captureMs / 1000).toFixed(1)} s   ·   Compare ${(timings.comparisonMs / 1000).toFixed(1)} s`}
                    </Text>
                )}
            </Stack>

            <ErrorAlert
                message={failure ?? run.error ?? null}
            />

            {active && <RunProgress run={run} />}

            {(!!issues || !!run.pending.length) && (
                <Accordion variant="separated" radius="md">
                    {!!issues && (
                        <Accordion.Item value="issues">
                            <Accordion.Control>{`${issues} discovery or capture issues`}</Accordion.Control>

                            <Accordion.Panel>
                                <ScanIssues run={run} />
                            </Accordion.Panel>
                        </Accordion.Item>
                    )}

                    {!!run.pending.length && (
                        <Accordion.Item value="pending">
                            <Accordion.Control>{`${run.pending.length} pending URLs`}</Accordion.Control>

                            <Accordion.Panel><PendingUrls run={run} /></Accordion.Panel>
                        </Accordion.Item>
                    )}
                </Accordion>
            )}

            {run.status === 'complete' && <Comparisons run={run} />}
        </Module>
    );
}
