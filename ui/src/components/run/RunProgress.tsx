import { useEffect, useState } from 'react';
import { Group, Paper, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import { activityLabel, formatResolution, imagePath, parsePageUrl, progressOf } from '@/ui/format';
import { useQueryClient } from '@tanstack/react-query';
import type { ListedRun, Run } from '@/ui/types';

function time(seconds: number) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function RunProgress({ run }: { run: Run }) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, []);
    const { step, startedAt, done = 0, total = 0 } = run.activity ?? {};
    const elapsed = Math.max(0, Math.floor((now - Date.parse(run.createdAt)) / 1000));
    const remaining = startedAt && done && step !== 'scraping'
        ? Math.max(0, Math.round((now - Date.parse(startedAt)) / 1000 * (total - done) / done)) : null;
    const previous = useQueryClient().getQueryData<ListedRun[]>(['listedRuns'])?.find(item =>
        item.run.urlId === run.urlId && item.run.mode === run.mode && item.run.timings && !item.run.retryOf)?.run;
    const estimate = previous?.timings?.totalMs;
    const eta = estimate && !run.retryOf && estimate > elapsed * 1000
        ? Math.ceil(estimate / 1000 - elapsed) : null;
    const percent = progressOf(run);
    const recent = run.captures?.slice(-4).reverse() ?? [];

    return (
        <Paper withBorder p="lg">
            <Stack>
                <Group justify="space-between">
                    <Text fw={600} aria-live="polite">{activityLabel(run) ?? 'Waiting to start'}</Text>

                    <Text fw={600}>{`≈ ${percent}%`}</Text>
                </Group>

                <Progress
                    value={Math.max(percent, 1)}
                    animated
                    size="lg"
                    aria-label="Estimated scan progress"
                />

                <Group justify="space-between">
                    <Text size="sm">{`Elapsed ${time(elapsed)}`}</Text>

                    {eta !== null && <Text size="sm" c="dimmed">{`≈ ${time(eta)} remaining based on the previous scan`}</Text>}

                    {remaining !== null && <Text size="sm" c="dimmed">{`About ${time(remaining)} left in this step`}</Text>}
                </Group>

                <SimpleGrid cols={{ base: 1, sm: 3 }}>
                    {['scraping', 'capturing', 'comparing'].map((phase, index) => {
                        const current = phase === step;
                        const finished = step === 'comparing' && index < 2 || step === 'capturing' && !index;
                        const count = current && total ? ` · ${done} / ${total}` : '';

                        return (
                            <Text
                                key={phase}
                                size="sm"
                                fw={600}
                                c={current ? 'violet' : finished ? 'teal' : 'dimmed'}
                            >
                                {`${finished ? '✓' : index + 1}  ${['Discover pages', 'Capture screenshots', 'Compare'][index]}${count}`}
                            </Text>
                        );
                    })}
                </SimpleGrid>

                {!!recent.length && <Text size="sm" fw={600}>Recent captures</Text>}

                <SimpleGrid cols={{ base: 2, md: 4 }}>
                    {recent.map(item => (
                        <Stack key={item.urlId + formatResolution(item.resolution)} gap={4} style={{ minWidth: 0 }}>
                            {item.status === 'captured' ? (
                                <img alt="" style={{ width: '100%', borderRadius: 6 }} src={imagePath(run.id, item.urlId, 'images', item.resolution, true)} />
                            ) : <Text size="xs" c="red" lineClamp={3}>{item.message}</Text>}

                            <Text size="sm" truncate title={item.url}>{parsePageUrl(item.url)?.pathname ?? item.url}</Text>

                            <Text size="xs" c="dimmed">{formatResolution(item.resolution)}</Text>
                        </Stack>
                    ))}
                </SimpleGrid>
            </Stack>
        </Paper>
    );
}
