import { LoadingState } from '@/ui/components/Status';
import CreateProjectButton from '@/ui/components/CreateProjectButton';
import ProjectGrid from '@/ui/components/entities/ProjectGrid';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useProjects } from '@/ui/hooks/queries/useProjects';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import Module from '@/ui/components/Module';

export function ProjectOverviewPage() {

    useWindowTitle('Projects');

    const { projects, isLoading: isProjectsLoading } = useProjects();
    const { runs, isLoading: isListedRunsLoading } = useListedRuns();

    return (
        <Module
            title="Projects"
            crumbs={[
                {
                    label: 'Dashboard',
                    to: '/',
                },
                {
                    label: 'Projects',
                },
            ]}
            actions={<CreateProjectButton />}
        >
            {isProjectsLoading || isListedRunsLoading ? (
                <LoadingState label="Loading projects…" />
            ) : (
                <ProjectGrid projects={projects || []} runs={runs || []} />
            )}
        </Module>
    );
}
