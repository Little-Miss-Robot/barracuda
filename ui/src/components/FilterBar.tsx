import { CloseButton, Group, Select, TextInput, type SelectProps } from '@mantine/core';
import { FunnelSimpleIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

type Props = {
    label: string;
    placeholder: string;
    query: string;
    onSearch: (query: string) => void;
    children: ReactNode;
};

export function FilterBar({ label, placeholder, query, onSearch, children }: Props) {
    return (
        <Group gap="xs" role="search" aria-label={label}>
            <TextInput
                flex="1 1 260px"
                miw={0}
                radius="sm"
                variant="filled"
                aria-label={label}
                placeholder={placeholder}
                leftSection={<MagnifyingGlassIcon size={18} />}
                value={query}
                onChange={(event) => onSearch(event.currentTarget.value)}
                rightSection={query && <CloseButton size="sm" aria-label="Clear search" onClick={() => onSearch('')} />}
            />

            {children}
        </Group>
    );
}

export function FilterSelect(props: SelectProps) {
    return (
        <Select
            variant="filled"
            radius="sm"
            w={{ base: '100%', sm: 188 }}
            aria-label="Filter by status"
            placeholder="All statuses"
            leftSection={<FunnelSimpleIcon size={17} />}
            clearable
            {...props}
        />
    );
}
