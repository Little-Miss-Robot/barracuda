import { modes } from '@/ui/components/project/discovery';
import { Switch, Paper, Radio, Title, NumberInput, SimpleGrid, Stack, Text, Textarea, TextInput } from '@mantine/core';
import type { ScanSettings } from '@/entities/Scan';

type Props = {
    settings: ScanSettings;
    extraUrls: string[];
    onExtraUrls: (urls: string[]) => void;
    onChange: (settings: ScanSettings) => void;
};

export function ScanSettingsFields({ settings, onChange, extraUrls, onExtraUrls }: Props) {
    const patch = (change: Partial<ScanSettings>) => onChange({ ...settings, ...change });
    const discovery = settings.mode === 'crawl' || settings.mode === 'sitemap';
    function number(key: 'maxPages' | 'concurrency' | 'timeoutMs' | 'delayMs', label: string, max: number) {
        return (
            <NumberInput
                label={label}
                min={key === 'delayMs' ? 0 : 1}
                max={max}
                required
                allowDecimal={false}
                value={Number.isNaN(settings[key]) ? '' : settings[key]}
                onChange={(value) => patch({ [key]: value === '' ? NaN : Number(value) })}
            />
        );
    }

    return (
        <>
            <Paper withBorder p="lg">
                <Stack gap="md">
                    <Title order={4}>Page selection</Title>

                    <Radio.Group
                        aria-label="Page selection"
                        value={settings.mode}
                        onChange={(mode) => patch({ mode: mode as ScanSettings['mode'] })}
                    >
                        <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }}>
                            {Object.entries(modes).map(([mode, option]) => (
                                <Radio.Card
                                    key={mode}
                                    value={mode}
                                    p="md"
                                    radius="md"
                                    style={
                                        settings.mode === mode
                                            ? {
                                                borderColor: 'var(--mantine-primary-color-5)',
                                                background: 'var(--mantine-primary-color-light)',
                                            }
                                            : undefined
                                    }
                                >
                                    <Stack gap={6}>
                                        <Radio.Indicator />

                                        <Text fw={600} size="sm">
                                            {option.label}
                                        </Text>

                                        <Text size="sm" c="dimmed">
                                            {option.description}
                                        </Text>
                                    </Stack>
                                </Radio.Card>
                            ))}
                        </SimpleGrid>
                    </Radio.Group>

                    {discovery && number('maxPages', 'Max discovered pages', 10000)}

                    {settings.mode === 'baseline' && (
                        <Text size="sm" c="dimmed">
                            Uses the exact page list from the approved run. Create a baseline first.
                        </Text>
                    )}

                    {settings.mode === 'custom' && (
                        <Textarea
                            required
                            label="Custom URLs"
                            description="One path or full URL per line. Include / to capture the homepage."
                            placeholder={'/\n/contact\n/about'}
                            autosize
                            minRows={4}
                            maxRows={12}
                            value={settings.customUrls.join('\n')}
                            onChange={(event) => patch({ customUrls: event.currentTarget.value.split('\n') })}
                        />
                    )}

                    {settings.mode === 'sitemap' && (
                        <TextInput
                            required
                            label="Sitemap path or URL"
                            description="Use a sitemap on the project origin."
                            value={settings.sitemapUrl}
                            onChange={(event) => patch({ sitemapUrl: event.currentTarget.value })}
                        />
                    )}

                    {discovery && (
                        <>
                            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                                <Textarea
                                    label="Include paths"
                                    placeholder="/nl/**"
                                    value={settings.include.join('\n')}
                                    onChange={(event) => patch({ include: event.currentTarget.value.split('\n') })}
                                />

                                <Textarea
                                    label="Exclude paths"
                                    placeholder="/admin/**"
                                    value={settings.exclude.join('\n')}
                                    onChange={(event) => patch({ exclude: event.currentTarget.value.split('\n') })}
                                />
                            </SimpleGrid>

                            <Text size="xs" c="dimmed">
                                One glob per line. Use ** to match nested paths. Exclusions take priority.
                            </Text>

                            <Textarea
                                label="Extra URLs"
                                description="One full URL per line. These pages bypass the page limit and path filters."
                                placeholder="https://example.com/contact"
                                autosize
                                minRows={2}
                                maxRows={8}
                                value={extraUrls.join('\n')}
                                onChange={(event) => onExtraUrls(event.currentTarget.value.split('\n'))}
                            />
                        </>
                    )}

                    {settings.mode !== 'baseline' && (
                        <Switch
                            label="Strip query parameters"
                            checked={settings.ignoreQuery}
                            onChange={(event) => patch({ ignoreQuery: event.currentTarget.checked })}
                        />
                    )}
                </Stack>
            </Paper>

            <Paper withBorder p="lg">
                <Stack gap="md">
                    <Title order={4}>Performance &amp; capture</Title>

                    <SimpleGrid cols={{ base: 1, sm: 3 }}>
                        {number('concurrency', 'Parallel pages (1–16)', 16)}

                        {number('timeoutMs', 'Navigation timeout (ms)', 300000)}

                        {number('delayMs', 'Delay before screenshot (ms)', 60000)}
                    </SimpleGrid>

                    <Switch
                        label="Capture the full page"
                        checked={settings.fullPage}
                        onChange={(event) => patch({ fullPage: event.currentTarget.checked })}
                    />
                </Stack>
            </Paper>
        </>
    );
}
