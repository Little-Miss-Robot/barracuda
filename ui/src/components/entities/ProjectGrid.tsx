import { SimpleGrid } from '@mantine/core';
import type { ProjectRow } from '@/ui/components/project/overview';
import { ProjectCard } from '@/ui/components/entities/ProjectCard';

export default function ProjectGrid({ rows, list = false }: { rows: ProjectRow[]; list?: boolean }) {
    return (
        <SimpleGrid cols={list ? 1 : { base: 1, sm: 2, lg: 3 }} spacing={list ? 'xs' : 'md'}>
            {rows.map((row) => (
                <ProjectCard key={row.project.urlId} row={row} list={list} />
            ))}
        </SimpleGrid>
    );
}
