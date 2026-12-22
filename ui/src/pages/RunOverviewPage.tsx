import { RunsTable } from '@/ui/components/entities/RunsTable';
import { LoadingState } from '@/ui/components/Status';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { useListedRuns } from '@/ui/hooks/queries/useListedRuns';
import Module from '@/ui/components/Module';

export function RunOverviewPage() {
    const { runs, isLoading } = useListedRuns();

    useWindowTitle('Runs');

    return (
        <Module
            title="Runs"
            crumbs={[
                { label: 'Dashboard', to: '/' },
                { label: 'Runs' },
            ]}
        >
            {isLoading ? (
                <LoadingState label="Loading runs…" />
            ) : (
                <RunsTable runs={runs || []} empty="No runs yet." showUrl />
            )}
        </Module>
    );
}
