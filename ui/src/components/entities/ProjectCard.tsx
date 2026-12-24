import { Badge, Card, Group, Stack, Text } from '@mantine/core';
import { Link } from 'react-router-dom';
import { formatTime } from '@/ui/format';
import { statuses, type ProjectRow } from '@/ui/components/project/overview';
import { ProjectActions } from '@/ui/components/project/ProjectActions';
import RunThumbnail from '@/ui/components/entities/RunThumbnail';

import styles from '@/ui/components/clickable.module.css';

export function ProjectCard({ row, list }: { row: ProjectRow; list: boolean }) {
    const { project, latest, status, label } = row;
    const path = '/projects/' + project.urlId;
    const count = project.resolutions.length;

    return (
        <Card className={styles.card} withBorder padding="md">
            {!list && (
                <Card.Section mb="md">
                    <RunThumbnail run={latest?.run} />
                </Card.Section>
            )}

            <Group
                align="center"
                gap="md"
                justify="space-between"
                style={{ flexDirection: list ? 'row' : 'column', alignItems: list ? 'center' : 'stretch', flex: 1 }}
            >
                <Stack gap={3} flex={list ? '1 1 190px' : 1} miw={0}>
                    <Link to={path} className={styles.link}>
                        {project.name}
                    </Link>

                    <Text c="dimmed" size="sm" truncate>
                        {project.url}
                    </Text>

                    <Text size="xs" c="dimmed">
                        {latest && latest.run.urls.length + (latest.run.urls.length === 1 ? ' page · ' : ' pages · ')}

                        {count + (count === 1 ? ' resolution' : ' resolutions')}
                    </Text>
                </Stack>

                <Stack gap={4}>
                    {latest ? (
                        <>
                            <Badge variant="light" color={statuses[status].color}>
                                {label}
                            </Badge>

                            <Text size="xs" c="dimmed">
                                {formatTime(latest.run.createdAt)}
                            </Text>
                        </>
                    ) : (
                        <Text size="sm" c="dimmed">
                            {label}
                        </Text>
                    )}
                </Stack>

                <ProjectActions compact project={project} activeId={status === 'active' ? latest?.run.id : undefined} />
            </Group>
        </Card>
    );
}
