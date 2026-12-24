import { ActionIcon, Text, Tooltip } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { TrashIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { deleteRun, messageFrom } from '@/ui/api';
import { isActive } from '@/ui/format';
import type { ListedRun } from '@/ui/types';

import styles from '@/ui/components/clickable.module.css';

export function DeleteRunButton({ item }: { item: ListedRun }) {
    const queryClient = useQueryClient();
    const [deletingId, setDeletingId] = useState<string | null>(null);

    if (item.approved || isActive(item.run.status)) {
        return null;
    }

    function confirmDelete(runId: string) {
        modals.openConfirmModal({
            title: 'Delete run',
            children: (
                <Text size="sm">
                    Delete run
                    {' '}

                    {runId}
                    ? Its screenshots and comparison images will be removed. Other runs that used it as a baseline will lose their comparison results.
                </Text>
            ),
            labels: { confirm: 'Delete run', cancel: 'Cancel' },
            confirmProps: { color: 'red' },
            onConfirm: () => {
                void remove(runId);
            },
        });
    }

    async function remove(runId: string) {
        setDeletingId(runId);

        try {
            await deleteRun(runId);
            await queryClient.invalidateQueries({ queryKey: ['listedRuns'] });
            await queryClient.invalidateQueries({ queryKey: ['listedRun'] });
        } catch (reason) {
            notifications.show({
                color: 'red',
                title: 'Could not delete run',
                message: messageFrom(reason),
            });
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <Tooltip label="Delete run">
            <ActionIcon
                className={styles.action}
                variant="filled"
                size={38}
                color="red"
                aria-label={`Delete run ${item.run.id}`}
                loading={deletingId === item.run.id}
                onClick={() => confirmDelete(item.run.id)}
            >
                <TrashIcon size={20} />
            </ActionIcon>
        </Tooltip>
    );
}
