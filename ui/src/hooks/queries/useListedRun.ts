import { useQuery } from '@tanstack/react-query';
import { getRun } from '@/ui/api';
import { ListedRun } from '@/entities/ListedRun';

export const useListedRun = (id: string) => {
    const query = useQuery<ListedRun>({
        queryKey: ['listedRun', id],
        refetchInterval: query => {
            const status = query.state.data?.run.status;
            return status === 'running' || status === 'queued' ? 2000 : false;
        },
        queryFn: () => getRun(id),
    });

    return {
        run: query.data,
        isLoading: query.isLoading,
        error: query.error,
    };
};