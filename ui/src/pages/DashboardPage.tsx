import { Anchor, Center, Group, NavLink, Stack, Text, Title } from '@mantine/core';
import { ArrowRightIcon, FishSimpleIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import CreateProjectButton from '@/ui/components/CreateProjectButton';
import { ErrorAlert } from '@/ui/components/Status';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import { useProjects } from '@/ui/hooks/queries/useProjects';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';

export function DashboardPage() {
    useWindowTitle('Dashboard');

    const { projects = [], isLoading, error } = useProjects();
    const { runs = [] } = useListedRuns();

    const byId = new Map(projects.map(project => [project.urlId, project]));

    // Runs are newest first. Include unscanned projects after the recent ones.
    const ids = new Set([...runs.map(item => item.run.urlId), ...byId.keys()]);
    const shortcuts = Array.from(ids, id => byId.get(id)).filter(project => !!project).slice(0, 4);

    return (
        <Center mih="82dvh">
            <Stack
                align="center"
                gap="xl"
                w="100%"
                maw={520}
            >
                <Stack align="center" gap="sm" ta="center">
                    <FishSimpleIcon size={64} weight="fill" color="light-dark(var(--mantine-primary-color-filled), var(--mantine-primary-color-3))" />

                    <Title order={1} fz="clamp(2rem, 4vw, 2.75rem)" lh={1.15}>Welcome to Barracuda</Title>

                    {!isLoading && !error && !projects.length && (
                        <Text c="dimmed" size="lg">Create a project to get started.</Text>
                    )}
                </Stack>

                {error && <ErrorAlert message={error.message} />}

                {shortcuts.length > 0 && (
                    <Stack w="100%" gap={4}>
                        <Group justify="space-between" px="sm" mb={4}>
                            <Text size="sm" fw={600}>Your projects</Text>

                            <Anchor component={Link} to="/projects" size="sm">View all</Anchor>
                        </Group>

                        {shortcuts.map(project => (
                            <NavLink
                                key={project.urlId}
                                component={Link}
                                to={'/projects/' + project.urlId}
                                label={<Text fw={500} truncate>{project.name}</Text>}
                                description={<Text size="sm" c="dimmed" truncate>{project.url}</Text>}
                                rightSection={<ArrowRightIcon size={18} />}
                                styles={{ body: { minWidth: 0 } }}
                            />
                        ))}
                    </Stack>
                )}

                <CreateProjectButton />
            </Stack>
        </Center>
    );
}
