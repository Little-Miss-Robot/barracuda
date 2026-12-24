import { javascript } from '@codemirror/lang-javascript';
import { indentUnit } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { ActionIcon, Box, Group, Stack, Text, Title, Tooltip, useComputedColorScheme } from '@mantine/core';
import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon, CodeIcon } from '@phosphor-icons/react';
import CodeMirror from '@uiw/react-codemirror';
import { useState } from 'react';

const extensions = [
    javascript(),
    indentUnit.of('    '),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({
        'aria-label': 'Screenshot script',
        spellcheck: 'false',
        autocapitalize: 'off',
    }),
    EditorView.theme({
        '.cm-scroller': {
            fontFamily: 'var(--mantine-font-family-monospace)',
            fontSize: '0.875rem',
            lineHeight: '1.65',
        },
        '.cm-content': { paddingBlock: '0.75rem' },
        '&.cm-focused': { outline: '2px solid var(--mantine-primary-color-5)', outlineOffset: '-2px' },
    }),
];

type Props = {
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
    limit: number;
};

export default function ScreenshotScriptEditor({ value, onChange, disabled, limit }: Props) {
    const theme = useComputedColorScheme('light');
    const [expanded, setExpanded] = useState(false);
    const toggleLabel = expanded ? 'Shrink editor' : 'Expand editor';
    const length = value.trim().length;

    return (
        <Stack gap="sm" miw={0}>
            <Stack gap={4}>
                <Title order={4}>Screenshot script</Title>

                <Text size="sm" c="dimmed">
                    This JavaScript runs on each page before the screenshot. Use it to hide a cookie banner or other dynamic content.
                </Text>
            </Stack>

            <Box
                bdrs="md"
                bd="1px solid var(--mantine-color-default-border)"
                bg="var(--mantine-color-default-hover)"
                style={{ overflow: 'hidden' }}
            >
                <Group justify="space-between" px="sm" py={6}>
                    <Group gap="xs">
                        <CodeIcon size={18} />

                        <Text size="sm" fw={500}>JavaScript</Text>
                    </Group>

                    <Tooltip label={toggleLabel}>
                        <ActionIcon
                            type="button"
                            variant="default"
                            aria-label={toggleLabel}
                            aria-expanded={expanded}
                            onClick={() => setExpanded(!expanded)}
                        >
                            {expanded ? <ArrowsInSimpleIcon size={18} /> : <ArrowsOutSimpleIcon size={18} />}
                        </ActionIcon>
                    </Tooltip>
                </Group>

                <CodeMirror
                    value={value}
                    onChange={onChange}
                    extensions={extensions}
                    theme={theme}
                    height={expanded ? '60dvh' : '15rem'}
                    readOnly={disabled}
                    editable={!disabled}
                    placeholder={"document.querySelector('#cookie-notice')?.remove();"}
                />

                <Group justify="space-between" px="sm" py={6}>
                    <Text size="xs" c="dimmed">Tab to indent · Esc then Tab to leave</Text>

                    <Text size="xs" c={length > limit ? 'red' : 'dimmed'}>
                        {length.toLocaleString('en') + ' / ' + limit.toLocaleString('en')}
                    </Text>
                </Group>
            </Box>
        </Stack>
    );
}
