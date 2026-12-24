import { Checkbox, Fieldset, NumberInput, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from '@mantine/core';
import type { ScanSettings } from '@/entities/Scan';

type Props = {
    settings: ScanSettings;
    onChange: (settings: ScanSettings) => void;
};

export function ScanSettingsFields({ settings, onChange }: Props) {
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
                onChange={value => patch({ [key]: value === '' ? NaN : Number(value) })}
            />
        );
    }

    return (
        <Fieldset legend="Scan settings">
            <Stack gap="sm">
                <Select
                    label="Page selection"
                    allowDeselect={false}
                    value={settings.mode}
                    onChange={mode => mode && patch({ mode: mode as ScanSettings['mode'] })}
                    data={[
                        { value: 'crawl', label: 'Crawl internal links' },
                        { value: 'custom', label: 'Custom URLs only' },
                        { value: 'sitemap', label: 'XML sitemap' },
                        { value: 'baseline', label: 'Reuse approved baseline URLs' },
                    ]}
                />
                {settings.mode === 'baseline' && (
                    <Text size="sm" c="dimmed">Uses the exact page list from the approved run. Create a baseline first.</Text>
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
                        onChange={event => patch({ customUrls: event.currentTarget.value.split('\n') })}
                    />
                )}
                {settings.mode === 'sitemap' && (
                    <TextInput
                        required
                        label="Sitemap path or URL"
                        description="Use a sitemap on the project origin."
                        value={settings.sitemapUrl}
                        onChange={event => patch({ sitemapUrl: event.currentTarget.value })}
                    />
                )}
                {discovery && (
                    <>
                        <SimpleGrid cols={{ base: 1, sm: 2 }}>
                            <Textarea
                                label="Include paths"
                                placeholder="/nl/**"
                                value={settings.include.join('\n')}
                                onChange={event => patch({ include: event.currentTarget.value.split('\n') })}
                            />
                            <Textarea
                                label="Exclude paths"
                                placeholder="/admin/**"
                                value={settings.exclude.join('\n')}
                                onChange={event => patch({ exclude: event.currentTarget.value.split('\n') })}
                            />
                        </SimpleGrid>
                        <Text size="xs" c="dimmed">One glob per line. Use ** to match nested paths. Exclusions take priority.</Text>
                    </>
                )}
                {settings.mode !== 'baseline' && (
                    <Checkbox
                        label="Strip query parameters"
                        checked={settings.ignoreQuery}
                        onChange={event => patch({ ignoreQuery: event.currentTarget.checked })}
                    />
                )}
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {discovery && number('maxPages', 'Max discovered pages', 10000)}
                    {number('concurrency', 'Parallel pages (1–16)', 16)}
                    {number('timeoutMs', 'Navigation timeout (ms)', 300000)}
                    {number('delayMs', 'Delay before screenshot (ms)', 60000)}
                </SimpleGrid>
                <Checkbox
                    label="Capture the full page"
                    checked={settings.fullPage}
                    onChange={event => patch({ fullPage: event.currentTarget.checked })}
                />
            </Stack>
        </Fieldset>
    );
}
