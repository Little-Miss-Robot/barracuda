import { Button, Group, NumberInput, Slider, Stack, Text, Title } from '@mantine/core';
import { MonitorIcon, SortAscendingIcon } from '@phosphor-icons/react';
import { useSearchParams } from 'react-router-dom';
import { label } from '@/ui/format';
import type { Run } from '@/ui/types';
import { ComparisonCard } from '@/ui/components/comparisons/ComparisonCard';
import { reviewList, sizeOf, threshold } from '@/ui/components/comparisons/review';
import RunChart from '@/ui/components/entities/RunChart';
import { FilterBar, FilterSelect } from '@/ui/components/FilterBar';

export function Comparisons({ run }: { run: Run }) {
    const [params, setParams] = useSearchParams();
    function set(key: string, value: string) {
        const next = new URLSearchParams(params);

        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }

        setParams(next, { replace: true, preventScrollReset: true });
    }
    const items = run.comparisons;

    if (!items.length) {
        return <Text c="dimmed">No comparisons available for this run.</Text>;
    }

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

            <Stack>
                <Group gap="xs">
                    {statuses.map((status) => {
                        const count =
                            status === 'all' ? items.length : items.filter((item) => item.status === status).length;
                        const selected = (params.get('status') ?? 'all') === status;

                        return (
                            <Button
                                key={status}
                                size="xs"
                                radius="xl"
                                variant={selected ? 'filled' : 'light'}
                                color={selected ? 'primary' : 'gray'}
                                aria-pressed={selected}
                                disabled={!count}
                                onClick={() => set('status', status === 'all' ? '' : status)}
                            >
                                {`${status === 'all' ? 'All' : label(status)}  ${count}`}
                            </Button>
                        );
                    })}
                </Group>

                <FilterBar
                    label="Search pages"
                    placeholder="Search by URL or path"
                    query={params.get('q') ?? ''}
                    onSearch={(value) => set('q', value)}
                >
                    <FilterSelect
                        aria-label="Resolution"
                        placeholder="All resolutions"
                        leftSection={<MonitorIcon size={18} />}
                        data={sizes}
                        value={params.get('size')}
                        onChange={(value) => set('size', value ?? '')}
                    />

                    <FilterSelect
                        aria-label="Sort by"
                        leftSection={<SortAscendingIcon size={18} />}
                        value={params.get('sort') ?? 'score'}
                        allowDeselect={false}
                        clearable={false}
                        data={[
                            { value: 'score', label: 'Biggest change' },
                            { value: 'url', label: 'URL' },
                            { value: 'status', label: 'Status' },
                        ]}
                        onChange={(value) => set('sort', value === 'score' ? '' : (value ?? ''))}
                    />
                </FilterBar>

                <Group gap="md">
                    <Text size="sm" fw={500}>
                        Minimum change
                    </Text>

                    <Group
                        gap="md"
                        wrap="nowrap"
                        flex="1 1 240px"
                        maw={480}
                        miw={0}
                        pl={8}
                    >
                        <Slider
                            flex={1}
                            min={0}
                            max={100}
                            step={0.1}
                            value={min}
                            onChange={(value) => set('min', value ? String(value) : '')}
                            thumbLabel="Minimum change percentage"
                            label={(value) => value + '%'}
                        />

                        <NumberInput
                            variant="filled"
                            radius="xl"
                            w={92}
                            min={0}
                            max={100}
                            step={0.1}
                            decimalScale={2}
                            suffix="%"
                            aria-label="Minimum change"
                            value={min}
                            onChange={(value) => set('min', value ? String(value) : '')}
                        />
                    </Group>

                    <Button
                        variant="light"
                        radius="xl"
                        size="xs"
                        onClick={() => set('min', '3')}
                    >
                        ≥ 3%
                    </Button>

                    <Button
                        variant="subtle"
                        color="gray"
                        radius="xl"
                        size="xs"
                        ml="auto"
                        disabled={!params.size}
                        onClick={() => setParams({}, { replace: true })}
                    >
                        Reset filters
                    </Button>
                </Group>

                {min > 0 && (
                    <Text size="xs" c="dimmed">
                        Pages without a score stay visible.
                    </Text>
                )}
            </Stack>

            {!visible.length && (
                <Text ta="center" c="dimmed" py="xl">
                    No pages match these filters.
                </Text>
            )}

            <Stack gap="sm" mt="lg">
                {visible.map((item) => (
                    <ComparisonCard key={item.urlId + sizeOf(item)} run={run} comparison={item} />
                ))}
            </Stack>
        </Stack>
    );
}
