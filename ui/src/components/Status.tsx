import { Alert, Group, Loader, Text } from '@mantine/core';
import Module from '@/ui/components/Module';

export function ErrorAlert({ message }: { message: string | null }) {
    if (!message) {
        return null;
    }

    return (
        <Alert color="red" role="alert">
            {message}
        </Alert>
    );
}

export function LoadingState({ label }: { label: string }) {
    return (
        <Group gap="sm">
            <Loader size="sm" />

            <Text c="dimmed">{label}</Text>
        </Group>
    );
}

export function MissingResource({ title, message }: { title: string; message: string }) {
    return (
        <Module title={title}>
            <Text c="dimmed">{message}</Text>
        </Module>
    );
}
