import Module from '@/ui/components/Module';
import { LoadingState } from '@/ui/components/Status';

export function LogsPage() {

    return (
        <Module
            title="Logs"
            crumbs={[
                { label: 'Dashboard', to: '/' },
                { label: 'Logs' },
            ]}
        >
            <LoadingState label="Loading logs…" />
        </Module>
    );
}
