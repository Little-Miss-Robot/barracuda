import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Group, Stack, Text } from '@mantine/core';
import { FilterBar, FilterSelect } from '@/ui/components/FilterBar';
import { ErrorAlert, LoadingState } from '@/ui/components/Status';
import Module from '@/ui/components/Module';
import { RunList } from '@/ui/components/run/RunList';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import { useProjects } from '@/ui/hooks/queries/useProjects';
import { isActive } from '@/ui/format';

export function RunOverviewPage() {
    useWindowTitle('Runs');
    const { runs = [], isLoading, error } = useListedRuns();
    const { projects = [] } = useProjects();
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState<string | null>(null);
    const names = new Map(projects.map((project) => [project.urlId, project.name]));
    const needle = query.trim().toLowerCase();
    const matches = runs.filter(({ run }) => {
        if (status && status !== run.status) {
            return false;
        }

        return [names.get(run.urlId), run.url, run.id].some((value) => value?.toLowerCase().includes(needle));
    });

    return (
        <Module title="Runs">
            {isLoading ? (
                <LoadingState label="Loading runs…" />
            ) : error ? (
                <ErrorAlert message={error.message} />
            ) : !runs.length ? (
                <Stack align="flex-start" gap="sm">
                    <Text c="dimmed">Start a scan from a project to see it here.</Text>

                    <Button component={Link} to="/projects" variant="default">
                        View projects
                    </Button>
                </Stack>
            ) : (
                <>
                    <FilterBar
                        label="Search runs"
                        placeholder="Search by project, URL or run ID"
                        query={query}
                        onSearch={setQuery}
                    >
                        <FilterSelect
                            value={status}
                            onChange={setStatus}
                            data={[
                                { value: 'queued', label: 'Queued' },
                                { value: 'running', label: 'Running' },
                                { value: 'complete', label: 'Complete' },
                                { value: 'failed', label: 'Failed' },
                                { value: 'cancelled', label: 'Cancelled' },
                            ]}
                        />
                    </FilterBar>

                    {!matches.length && (
                        <Group>
                            <Text>No matching runs.</Text>

                            <Button
                                variant="default"
                                onClick={() => {
                                    setQuery('');
                                    setStatus(null);
                                }}
                            >
                                Clear filters
                            </Button>
                        </Group>
                    )}

                    <RunList
                        title="Active scans"
                        items={matches.filter((item) => isActive(item.run.status))}
                        names={names}
                    />

                    <RunList
                        title="Scan history"
                        items={matches.filter((item) => !isActive(item.run.status))}
                        names={names}
                    />
                </>
            )}
        </Module>
    );
}
