import { useEffect } from 'react';
import { isActive } from '@/ui/format';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRun } from '@/ui/api';
import { ListedRun } from '@/entities/ListedRun';

export const useListedRun = (id: string, poll = false) => {
    const client = useQueryClient();
    const query = useQuery<ListedRun>({
        queryKey: ['listedRun', id],
        queryFn: () => getRun(id),
        refetchInterval: query => poll && query.state.data && isActive(query.state.data.run.status) ? 2000 : false,
        refetchIntervalInBackground: poll,
    });

    // A direct link can open a run that started after the navbar loaded its list.
    const active = query.data && isActive(query.data.run.status);
    useEffect(() => {
        if (!active) {
            return;
        }

        const list = client.getQueryData<ListedRun[]>(['listedRuns']);

        if (!list?.some(item => item.run.id === id && isActive(item.run.status))) {
            void client.invalidateQueries({ queryKey: ['listedRuns'] });
        }
    }, [active, client, id]);

    return {
        run: query.data,
        isLoading: query.isLoading,
        error: query.error,
    };
};