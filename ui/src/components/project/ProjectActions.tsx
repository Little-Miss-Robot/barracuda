import { ActionIcon, Button, Group, Tooltip } from '@mantine/core';
import { GearIcon, PlayIcon, PulseIcon } from '@phosphor-icons/react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { createRun, messageFrom } from '@/ui/api';
import type { Project } from '@/ui/types';

import styles from '@/ui/components/clickable.module.css';

export function ProjectActions({
    project,
    activeId,
    compact,
}: {
    project: Project;
    activeId?: string;
    compact?: boolean;
}) {
    const client = useQueryClient();
    const navigate = useNavigate();
    const start = useMutation({
        mutationFn: () => createRun(project.url),
        onSuccess: ({ run }) => {
            void client.invalidateQueries({ queryKey: ['listedRuns'] });
            navigate('/runs/' + run.id);
        },
        onError: (reason) => notifications.show({ color: 'red', message: messageFrom(reason) }),
    });
    const settings = '/projects/' + project.urlId + '/settings';

    if (compact) {
        return (
            <Group gap="xs" wrap="nowrap">
                <Tooltip label="Settings">
                    <ActionIcon
                        className={styles.action}
                        component={Link}
                        to={settings}
                        aria-label={'Settings for ' + project.name}
                        size={40}
                        variant="default"
                    >
                        <GearIcon size={22} />
                    </ActionIcon>
                </Tooltip>

                {activeId ? (
                    <Tooltip label="View live scan">
                        <ActionIcon
                            className={styles.action}
                            component={Link}
                            to={'/runs/' + activeId}
                            aria-label={'View scan for ' + project.name}
                            size={40}
                        >
                            <PulseIcon size={22} />
                        </ActionIcon>
                    </Tooltip>
                ) : (
                    <Tooltip label="Start scan">
                        <ActionIcon
                            className={styles.action}
                            aria-label={'Start scan for ' + project.name}
                            size={40}
                            loading={start.isPending}
                            onClick={() => start.mutate()}
                        >
                            <PlayIcon size={20} weight="fill" />
                        </ActionIcon>
                    </Tooltip>
                )}
            </Group>
        );
    }

    return (
        <Group gap="xs">
            <Button
                component={Link}
                to={settings}
                size="sm"
                variant="default"
                leftSection={<GearIcon />}
            >
                Settings
            </Button>

            {activeId ? (
                <Button component={Link} size="sm" to={'/runs/' + activeId}>
                    View scan
                </Button>
            ) : (
                <Button
                    size="sm"
                    variant="filled"
                    loading={start.isPending}
                    onClick={() => start.mutate()}
                    leftSection={<PlayIcon />}
                >
                    Start scan
                </Button>
            )}
        </Group>
    );
}
