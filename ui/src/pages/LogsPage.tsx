import Module from '@/ui/components/Module';
import { LoadingState } from '@/ui/components/Status';

export function LogsPage() {

    return (
        <Module title="Logs">
            <LoadingState label="Loading logs…" />
        </Module>
    );
}
