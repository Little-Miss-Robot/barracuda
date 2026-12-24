import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import Module from '@/ui/components/Module';

export function NotFoundPage() {

    useWindowTitle('Not found');

    return (
        <Module title="Not found">
            That page does not exist.
        </Module>
    );
}
