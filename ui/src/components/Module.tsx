import { Group, Stack, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Crumbs, type Crumb } from '@/ui/components/Crumbs';

type Props = {
    title: string;
    parents?: Crumb[];
    current?: string;
    subtitle?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
};

export default function Module({ title, parents = [], current = title, subtitle, actions, children }: Props) {
    return (
        <Stack gap="xl">
            <Stack gap="md">
                <Crumbs parents={parents} current={current} />

                <Group justify="space-between">
                    <Stack gap={4} miw={0} style={{ overflowWrap: 'anywhere' }}>
                        <Title order={1} size="h2">{title}</Title>

                        {subtitle}
                    </Stack>

                    {actions && <Group gap="xs">{actions}</Group>}
                </Group>
            </Stack>

            {children}
        </Stack>
    );
}
