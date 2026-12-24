import { GridFourIcon, RowsIcon, SortAscendingIcon } from '@phosphor-icons/react';
import { Button, Group, SegmentedControl, Text } from '@mantine/core';
import { FilterBar, FilterSelect } from '@/ui/components/FilterBar';
import { useLocalStorage } from '@mantine/hooks';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ErrorAlert, LoadingState } from '@/ui/components/Status';
import CreateProjectButton from '@/ui/components/CreateProjectButton';
import ProjectGrid from '@/ui/components/entities/ProjectGrid';
import { newestFirst, projectRows, statuses } from '@/ui/components/project/overview';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useProjects } from '@/ui/hooks/queries/useProjects';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import Module from '@/ui/components/Module';

export function ProjectOverviewPage() {
    useWindowTitle('Projects');
    const { projects = [], isLoading, error } = useProjects();
    const listed = useListedRuns();
    const [params, setParams] = useSearchParams();
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState('name');
    const [view, setView] = useLocalStorage({ key: 'projectView', defaultValue: 'Grid' });
    const filter = params.get('status');
    const rows = projectRows(projects, listed.runs ?? []).filter(
        ({ project, status }) =>
            (!filter || filter === status) &&
            (project.name + ' ' + project.url).toLowerCase().includes(query.trim().toLowerCase()),
    );

    if (sort === 'latest') {
        rows.sort(newestFirst);
    }

    if (error || listed.error) {
        return <ErrorAlert message={(error ?? listed.error)!.message} />;
    }

    return (
        <Module title="Projects" actions={<CreateProjectButton />}>
            <FilterBar
                label="Search projects"
                placeholder="Search by name or URL"
                query={query}
                onSearch={setQuery}
            >
                <FilterSelect
                    value={filter}
                    onChange={(status) => setParams(status ? { status } : {})}
                    data={Object.entries(statuses).map(([value, { label }]) => ({ value, label }))}
                />

                <FilterSelect
                    aria-label="Sort projects"
                    clearable={false}
                    leftSection={<SortAscendingIcon size={18} />}
                    allowDeselect={false}
                    value={sort}
                    onChange={(value) => setSort(value ?? 'name')}
                    data={[
                        { value: 'name', label: 'Name A–Z' },
                        { value: 'latest', label: 'Latest scan' },
                    ]}
                />

                <SegmentedControl
                    radius="xl"
                    value={view}
                    onChange={setView}
                    data={[
                        { value: 'Grid', label: <GridFourIcon size={18} aria-label="Grid" /> },
                        { value: 'List', label: <RowsIcon size={18} aria-label="List" /> },
                    ]}
                />
            </FilterBar>

            {isLoading || listed.isLoading ? (
                <LoadingState label="Loading projects…" />
            ) : !projects.length ? (
                <Text>Create your first project to start scanning.</Text>
            ) : rows.length ? (
                <ProjectGrid rows={rows} list={view === 'List'} />
            ) : (
                <Group>
                    <Text>No matching projects.</Text>

                    <Button
                        variant="default"
                        onClick={() => {
                            setQuery('');
                            setParams({});
                        }}
                    >
                        Clear filters
                    </Button>
                </Group>
            )}
        </Module>
    );
}
