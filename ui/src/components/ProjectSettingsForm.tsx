import { ActionIcon, Button, Paper, Title, Group, NumberInput, Stack, Text, TextInput } from '@mantine/core';
import { PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import type { Project, Resolution } from '@/ui/types';
import { ScanSettingsFields } from '@/ui/components/ScanSettingsFields';
import { ErrorAlert, LoadingState } from '@/ui/components/Status';

const ScreenshotScriptEditor = lazy(() => import('@/ui/components/project/ScreenshotScriptEditor'));
const scriptLimit = 20_000;

type ResolutionDraft = {
    width: string;
    height: string;
};

export type ProjectSettingsInput = {
    scan: Project['scan'];
    name: string;
    resolutions: Resolution[];
    extraUrls: string[];
    screenshotScript: string;
};

type Props = {
    project: Project;
    saving: boolean;
    removing: boolean;
    error: string | null;
    onSave: (input: ProjectSettingsInput) => void;
    onRemove: () => void;
    clearError: () => void;
};

export function ProjectSettingsForm({ project, saving, removing, error, onSave, onRemove, clearError }: Props) {
    const [scan, setScan] = useState(project.scan);
    const [name, setName] = useState(project.name);
    const [resolutions, setResolutions] = useState<ResolutionDraft[]>(draftResolutions(project));
    const [extraUrls, setExtraUrls] = useState<string[]>(project.extraUrls);
    const [screenshotScript, setScreenshotScript] = useState(project.screenshotScript ?? '');
    const [editorVersion, setEditorVersion] = useState(0);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [confirmingRemove, setConfirmingRemove] = useState(false);

    function resetDraft() {
        setScan(project.scan);
        setName(project.name);
        setResolutions(draftResolutions(project));
        setExtraUrls(project.extraUrls);
        setScreenshotScript(project.screenshotScript ?? '');
        setValidationError(null);
        setConfirmingRemove(false);
    }

    useEffect(resetDraft, [project]);

    // Hidden fields keep their saved values. Switching modes retains drafts until save.
    const discovery = scan.mode === 'crawl' || scan.mode === 'sitemap';
    const currentScan = {
        ...scan,
        customUrls: scan.mode === 'custom' ? scan.customUrls : project.scan.customUrls,
        sitemapUrl: scan.mode === 'sitemap' ? scan.sitemapUrl : project.scan.sitemapUrl,
        maxPages: discovery ? scan.maxPages : project.scan.maxPages,
        include: discovery ? scan.include : project.scan.include,
        exclude: discovery ? scan.exclude : project.scan.exclude,
        ignoreQuery: scan.mode === 'baseline' ? project.scan.ignoreQuery : scan.ignoreQuery,
    };
    const parsed = readSettings(
        currentScan,
        name,
        resolutions,
        discovery ? extraUrls : project.extraUrls,
        screenshotScript,
    );
    const dirty = typeof parsed === 'string' || settingsDiffer(project, parsed);

    function updateResolution(index: number, patch: Partial<ResolutionDraft>) {
        setResolutions((current) =>
            current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
    }

    function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (typeof parsed === 'string') {
            setValidationError(parsed);

            return;
        }

        setValidationError(null);
        onSave(parsed);
    }

    return (
        <form onSubmit={onSubmit}>
            <fieldset disabled={saving || removing} style={{ padding: 0, margin: 0, border: 0, minWidth: 0 }}>
                <Stack gap="md">
                    <Paper withBorder p="lg">
                        <TextInput
                            label="Project name"
                            required
                            value={name}
                            onChange={(event) => setName(event.currentTarget.value)}
                        />
                    </Paper>

                    <ScanSettingsFields
                        settings={scan}
                        onChange={setScan}
                        extraUrls={extraUrls}
                        onExtraUrls={setExtraUrls}
                    />

                    <Paper withBorder p="lg">
                        <Title order={4}>Resolutions</Title>

                        <Text c="dimmed" size="sm" mb="md">
                            Width × height in pixels. Each page is captured once per resolution.
                        </Text>

                        <Stack gap="sm">
                            {resolutions.map((resolution, index) => (
                                <Group key={index} align="flex-end" wrap="nowrap">
                                    <NumberInput
                                        aria-label={`Resolution ${index + 1} width`}
                                        min={1}
                                        max={8192}
                                        allowDecimal={false}
                                        value={resolution.width}
                                        onChange={(value) => updateResolution(index, { width: String(value) })}
                                        w={120}
                                        miw={0}
                                    />

                                    <Text mb={8}>×</Text>

                                    <NumberInput
                                        aria-label={`Resolution ${index + 1} height`}
                                        min={1}
                                        max={8192}
                                        allowDecimal={false}
                                        value={resolution.height}
                                        onChange={(value) => updateResolution(index, { height: String(value) })}
                                        w={120}
                                        miw={0}
                                    />

                                    <ActionIcon
                                        variant="subtle"
                                        color="red"
                                        size="lg"
                                        aria-label={`Remove resolution ${index + 1}`}
                                        disabled={resolutions.length === 1}
                                        onClick={() =>
                                            setResolutions((current) =>
                                                current.filter((_, itemIndex) => itemIndex !== index))
                                        }
                                    >
                                        <TrashIcon size={16} />
                                    </ActionIcon>
                                </Group>
                            ))}

                            <Button
                                type="button"
                                variant="default"
                                leftSection={<PlusIcon size={16} />}
                                disabled={resolutions.length >= 8}
                                onClick={() =>
                                    setResolutions((current) => [...current, { width: '390', height: '844' }])
                                }
                                w="fit-content"
                            >
                                Add resolution
                            </Button>
                        </Stack>
                    </Paper>

                    <Paper withBorder p="lg">
                        <Suspense fallback={<LoadingState label="Loading script editor…" />}>
                            <ScreenshotScriptEditor
                                key={editorVersion}
                                value={screenshotScript}
                                onChange={setScreenshotScript}
                                disabled={saving || removing}
                                limit={scriptLimit}
                            />
                        </Suspense>
                    </Paper>

                    <Paper withBorder p="lg">
                        <Group justify="space-between">
                            <Stack gap={4}>
                                <Title order={4}>Remove project</Title>

                                <Text c="dimmed" size="sm">
                                    Permanently delete this project and all its runs.
                                </Text>
                            </Stack>

                            {confirmingRemove ? (
                                <>
                                    <Button
                                        type="button"
                                        color="red"
                                        loading={removing}
                                        onClick={onRemove}
                                    >
                                        Remove project and runs
                                    </Button>

                                    <Button type="button" variant="default" onClick={() => setConfirmingRemove(false)}>
                                        Cancel
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    type="button"
                                    variant="light"
                                    color="red"
                                    onClick={() => setConfirmingRemove(true)}
                                >
                                    Remove project
                                </Button>
                            )}
                        </Group>
                    </Paper>

                    <Paper
                        withBorder
                        shadow="sm"
                        p="sm"
                        pos="sticky"
                        bottom={8}
                        style={{ zIndex: 5 }}
                    >
                        <Stack gap="xs">
                            <ErrorAlert message={validationError ?? error} />

                            <Group justify="space-between">
                                <Text role="status" size="sm" c="dimmed">
                                    {dirty ? 'Unsaved changes' : 'All changes saved'}
                                </Text>

                                <Group gap="xs">
                                    <Button
                                        type="button"
                                        variant="default"
                                        onClick={() => {
                                            resetDraft();
                                            // Discard pending edits and the editor's undo history immediately.
                                            setEditorVersion(version => version + 1);
                                            clearError();
                                        }}
                                        disabled={!dirty}
                                    >
                                        Discard
                                    </Button>

                                    <Button type="submit" loading={saving} disabled={!dirty}>
                                        Save settings
                                    </Button>
                                </Group>
                            </Group>
                        </Stack>
                    </Paper>
                </Stack>
            </fieldset>
        </form>
    );
}

function draftResolutions(project: Project): ResolutionDraft[] {
    return project.resolutions.map((resolution) => ({
        width: String(resolution.width),
        height: String(resolution.height),
    }));
}

function readSettings(
    scan: Project['scan'],
    name: string,
    resolutions: ResolutionDraft[],
    extraUrls: string[],
    screenshotScript: string,
): ProjectSettingsInput | string {
    const trimmedName = name.trim();

    if (!trimmedName) {
        return 'Enter a project name.';
    }

    if (resolutions.length === 0) {
        return 'Choose at least one resolution.';
    }

    const parsedResolutions: Resolution[] = [];
    const seen = new Set<string>();

    for (const resolution of resolutions) {
        const width = Number(resolution.width);
        const height = Number(resolution.height);

        if (
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 1 ||
            height < 1 ||
            width > 8192 ||
            height > 8192
        ) {
            return 'Resolution width and height must be whole numbers from 1 to 8192.';
        }

        const key = `${width}x${height}`;

        if (seen.has(key)) {
            return 'Each resolution can only be listed once.';
        }

        seen.add(key);
        parsedResolutions.push({ width, height });
    }

    const parsedUrls: string[] = [];
    const seenUrls = new Set<string>();

    for (const value of extraUrls) {
        const trimmed = value.trim();

        if (!trimmed) {
            continue;
        }

        let parsed: URL;

        try {
            parsed = new URL(trimmed);
        } catch {
            return 'Each extra URL must be an HTTP or HTTPS URL.';
        }

        if (!['http:', 'https:'].includes(parsed.protocol)) {
            return 'Each extra URL must be an HTTP or HTTPS URL.';
        }

        parsed.hash = '';

        if (seenUrls.has(parsed.href)) {
            continue;
        }

        seenUrls.add(parsed.href);
        parsedUrls.push(parsed.href);
    }

    if (parsedUrls.length > 100) {
        return 'Enter at most 100 extra URLs.';
    }

    const script = screenshotScript.trim();

    if (script.length > scriptLimit) {
        return 'Use a screenshot script of 20,000 characters or fewer.';
    }

    return {
        scan,
        name: trimmedName,
        resolutions: parsedResolutions,
        extraUrls: parsedUrls,
        screenshotScript: script,
    };
}

function settingsDiffer(project: Project, parsed: ProjectSettingsInput): boolean {
    return (
        parsed.name !== project.name ||
        JSON.stringify(parsed.scan) !== JSON.stringify(project.scan) ||
        parsed.screenshotScript !== (project.screenshotScript ?? '') ||
        parsed.extraUrls.join('\n') !== project.extraUrls.join('\n') ||
        parsed.resolutions.length !== project.resolutions.length ||
        parsed.resolutions.some(
            (resolution, index) =>
                resolution.width !== project.resolutions[index]?.width ||
                resolution.height !== project.resolutions[index]?.height,
        )
    );
}
