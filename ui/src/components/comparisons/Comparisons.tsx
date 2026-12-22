import { Button, Group, NativeSelect, NumberInput, Paper, Slider, Stack, Text, TextInput, Title } from '@mantine/core';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useSearchParams } from 'react-router-dom';
import { label } from '@/ui/format';
import type { Run } from '@/ui/types';
import { ComparisonCard } from '@/ui/components/comparisons/ComparisonCard';
import { reviewList, sizeOf, threshold } from '@/ui/components/comparisons/review';
import RunChart from '@/ui/components/entities/RunChart';
import styles from '@/ui/components/comparisons/review.module.css';

export function Comparisons({ run }: { run: Run }) {
    const [params, setParams] = useSearchParams();
    function set(key: string, value: string) {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true, preventScrollReset: true });
    }
    const items = run.comparisons;
    if (!items.length) return <Text c="dimmed">No comparisons available for this run.</Text>;
    const visible = reviewList(run, params);
    const min = threshold(params);
    const sizes = [...new Set(items.map(sizeOf))];
    const statuses = ['all', 'changed', 'added', 'removed', 'unchanged', 'error'] as const;
    return (
        <Stack gap="md">
            <Group justify="space-between">
                <Title order={3}>Review screenshots</Title>
                <Text size="sm" c="dimmed" aria-live="polite">{`Showing ${visible.length} of ${items.length}`}</Text>
            </Group>
            <RunChart run={run} size={8} />
            <Paper withBorder p="md">
                <Stack>
                    <Group gap="xs">
                        {statuses.map(status => {
                            const count = status === 'all' ? items.length : items.filter(item => item.status === status).length;
                            const selected = (params.get('status') ?? 'all') === status;
                            return (
                                <Button
                                    key={status}
                                    size="xs"
                                    variant={selected ? 'filled' : 'default'}
                                    aria-pressed={selected}
                                    disabled={!count}
                                    onClick={() => set('status', status === 'all' ? '' : status)}
                                >
                                    {`${status === 'all' ? 'All' : label(status)}  ${count}`}
                                </Button>
                            );
                        })}
                    </Group>
                    <div className={styles.filters}>
                        <TextInput
                            label="Search pages"
                            placeholder="URL or path"
                            leftSection={<MagnifyingGlassIcon />}
                            value={params.get('q') ?? ''}
                            onChange={event => set('q', event.currentTarget.value)}
                        />
                        <NativeSelect
                            label="Resolution"
                            data={[{ value: '', label: 'All resolutions' }, ...sizes]}
                            value={params.get('size') ?? ''}
                            onChange={event => set('size', event.currentTarget.value)}
                        />
                        <NativeSelect
                            label="Sort by"
                            value={params.get('sort') ?? ''}
                            data={[{ value: '', label: 'Biggest change' }, { value: 'url', label: 'URL' }, { value: 'status', label: 'Status' }]}
                            onChange={event => set('sort', event.currentTarget.value)}
                        />
                        <div>
                            <Text size="sm" fw={500}>Minimum change</Text>
                            <Group gap="sm" wrap="nowrap">
                                <Slider
                                    flex={1}
                                    min={0}
                                    max={100}
                                    step={0.1}
                                    value={min}
                                    onChange={value => set('min', value ? String(value) : '')}
                                    thumbLabel="Minimum change percentage"
                                    label={value => value + '%'}
                                />
                                <NumberInput
                                    w={92}
                                    min={0}
                                    max={100}
                                    step={0.1}
                                    decimalScale={2}
                                    suffix="%"
                                    aria-label="Minimum change"
                                    value={min}
                                    onChange={value => set('min', value ? String(value) : '')}
                                />
                            </Group>
                        </div>
                    </div>
                    <Group gap="xs">
                        <Button variant="light" size="compact-xs" onClick={() => set('min', '3')}>≥ 3%</Button>
                        <Button variant="subtle" size="compact-xs" disabled={!params.size} onClick={() => setParams({}, { replace: true })}>Reset filters</Button>
                        {min > 0 && <Text size="xs" c="dimmed">Pages without a score stay visible.</Text>}
                    </Group>
                </Stack>
            </Paper>
            {!visible.length && <Text ta="center" c="dimmed" py="xl">No pages match these filters.</Text>}
            <Stack gap="xs">
                {visible.map(item => <ComparisonCard key={item.urlId + sizeOf(item)} run={run} comparison={item} />)}
            </Stack>
        </Stack>
    );
}
