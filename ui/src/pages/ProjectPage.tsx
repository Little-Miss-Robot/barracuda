import { Anchor, Grid, Stack, Text } from '@mantine/core';
import { Link, useParams } from 'react-router-dom';
import { RunList } from '@/ui/components/run/RunList';
import Module from '@/ui/components/Module';
import { ProjectLink } from '@/ui/components/project/ProjectLink';
import { ProjectActions } from '@/ui/components/project/ProjectActions';
import { LatestScan } from '@/ui/components/project/LatestScan';
import { discoverySummary } from '@/ui/components/project/discovery';
import { ErrorAlert, LoadingState } from '@/ui/components/Status';
import { formatResolution, formatTime, isActive } from '@/ui/format';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useProject } from '@/ui/hooks/queries/useProject';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';

export function ProjectPage() {
    const { urlId = '' } = useParams();
    const { project, error } = useProject(urlId);
    const listed = useListedRuns();
    useWindowTitle(project?.name ?? 'Project');

    const failure = error ?? listed.error;

    if (failure) {
        return <ErrorAlert message={failure.message} />;
    }

    if (!project || !listed.runs) {
        return <LoadingState label="Loading project…" />;
    }

    const runs = listed.runs.filter(item => item.run.urlId === urlId);
    const active = runs.find(item => isActive(item.run.status));
    const baseline = runs.find(item => item.approved)?.run;

    return (
        <Module
            title={project.name}
            parents={[{ label: 'Projects', to: '/projects' }]}
            subtitle={<ProjectLink url={project.url} />}
            actions={<ProjectActions project={project} activeId={active?.run.id} />}
        >
            <Grid align="stretch">
                <Grid.Col span={{ base: 12, md: 8 }} display="grid">
                    <LatestScan latest={runs[0]} />
                </Grid.Col>

                <Grid.Col span={{ base: 12, md: 4 }}>
                    <Stack
                        gap="md"
                        justify="center"
                        h="100%"
                        px="sm"
                        py="xs"
                    >
                        <Stack gap={3}>
                            <Text size="sm" fw={600}>Approved baseline</Text>

                            {baseline ? (
                                <Anchor
                                    component={Link}
                                    to={'/runs/' + baseline.id}
                                    size="sm"
                                    underline="always"
                                >
                                    {formatTime(baseline.createdAt)}
                                </Anchor>
                            ) : <Text size="sm" c="dimmed">None approved yet</Text>}
                        </Stack>

                        <Stack gap={3}>
                            <Text size="sm" fw={600}>Page selection</Text>

                            <Anchor
                                component={Link}
                                to={'/projects/' + urlId + '/settings'}
                                size="sm"
                                underline="hover"
                            >
                                {discoverySummary(project.scan)}
                            </Anchor>
                        </Stack>

                        <Stack gap={3}>
                            <Text size="sm" fw={600}>Resolutions</Text>

                            <Text size="sm" c="dimmed">{project.resolutions.map(formatResolution).join(' · ')}</Text>
                        </Stack>
                    </Stack>
                </Grid.Col>
            </Grid>

            <RunList title="Scan history" items={runs} />
        </Module>
    );
}
