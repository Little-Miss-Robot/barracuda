import { Anchor, Breadcrumbs, Text } from '@mantine/core';
import { CaretRightIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

export type Crumb = {
    label: string;
    to: string;
};

export function Crumbs({ parents, current }: { parents: Crumb[]; current: string }) {
    const links = [{ label: 'Dashboard', to: '/' }, ...parents];

    return (
        <Breadcrumbs
            component="nav"
            aria-label="Breadcrumb"
            separator={<CaretRightIcon size={12} />}
            separatorMargin="xs"
            style={{ flexWrap: 'wrap', rowGap: 4, overflowWrap: 'anywhere' }}
        >
            {links.map(item => (
                <Anchor
                    key={item.to}
                    component={Link}
                    to={item.to}
                    size="sm"
                    c="dimmed"
                >
                    {item.label}
                </Anchor>
            ))}

            <Text size="sm" aria-current="page">{current}</Text>
        </Breadcrumbs>
    );
}
