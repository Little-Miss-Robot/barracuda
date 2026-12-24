import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ActionIcon, Button, Group, SegmentedControl, Text, Tooltip } from '@mantine/core';
import { ArrowSquareOutIcon, ArrowsOutIcon, CaretLeftIcon, CaretRightIcon, XIcon } from '@phosphor-icons/react';
import { useListedRun } from '@/ui/hooks/queries/useListedRun';
import { useWindowTitle } from '@/ui/hooks/useWindowTitle';
import { imagePath } from '@/ui/format';
import { reviewList, reviewPath, sizeOf } from '@/ui/components/comparisons/review';
import { ScreenshotFrames } from '@/ui/components/comparisons/ScreenshotFrames';
import { OverlaySlider } from '@/ui/components/comparisons/OverlaySlider';
import { ComparisonStatusBadge } from '@/ui/components/entities/ComparisonStatusBadge';
import { LoadingState, MissingResource } from '@/ui/components/Status';
import styles from '@/ui/components/comparisons/viewer.module.css';
import type { Run } from '@/ui/types';

export function ComparisonPage() {
    const { runId = '' } = useParams();

    const { run, isLoading } = useListedRun(runId);

    if (isLoading) {
        return <LoadingState label="Loading comparison…" />;
    }

    if (!run) {
        return <MissingResource title="Run unavailable" message="This run could not be loaded." />;
    }

    return <Viewer run={run.run} />;
}

function Viewer({ run }: { run: Run }) {
    const { urlId, size } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();

    const root = useRef<HTMLDivElement>(null);

    const [mode, setMode] = useState('side');
    const [zoom, setZoom] = useState(100);
    const [value, setValue] = useState(50);
    const [fullscreen, setFullscreen] = useState(false);

    const items = reviewList(run, params);
    const index = items.findIndex(item => item.urlId === urlId && sizeOf(item).replace('×', 'x') === size);
    const item = items[index];
    const query = params.size ? '?' + params : '';
    const back = '/runs/' + run.id + query;
    const both = item && ['changed', 'unchanged'].includes(item.status) && !!run.baselineRunId;
    const changed = item?.status === 'changed';
    const active = both ? (!changed && mode === 'diff' ? 'side' : mode) : item?.status === 'removed' ? 'baseline' : 'current';

    useWindowTitle(item?.url ?? 'Comparison');

    function go(offset: number) {
        const next = items[index + offset];

        if (next) {
            navigate(reviewPath(run, next) + query, { replace: true });
        }
    }

    function toggleFullscreen() {
        if (document.fullscreenElement) {
            void document.exitFullscreen();
        } else if (document.fullscreenEnabled) {
            void root.current?.requestFullscreen();
        }
    }

    useEffect(() => {
        function onFullscreen() {
            setFullscreen(!!document.fullscreenElement);
        }

        function key(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey || event.target instanceof HTMLInputElement && event.target.type !== 'radio') {
                return;
            }

            if (event.key === 'Escape' && !document.fullscreenElement) {
                navigate(back);
            } else if (event.key === 'ArrowLeft') {
                go(-1);
            } else if (event.key === 'ArrowRight') {
                go(1);
            } else if (event.key.toLowerCase() === 'f') {
                toggleFullscreen();
            } else if (event.key.toLowerCase() === 'd' && changed) {
                setMode(active === 'diff' ? 'side' : 'diff');
            } else if (event.key === ' ' && both) {
                setMode(active === 'baseline' ? 'current' : 'baseline');
            } else {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
        }

        window.addEventListener('keydown', key, true);

        document.addEventListener('fullscreenchange', onFullscreen);

        return () => {
            window.removeEventListener('keydown', key, true);
            document.removeEventListener('fullscreenchange', onFullscreen);
        };
    });

    if (!item) {
        return <Link to={back}>Comparison unavailable · Back to run</Link>;
    }

    const path = (id: string, kind: 'images' | 'diffs' = 'images') => imagePath(id, item.urlId, kind, item.resolution);

    const before = run.baselineRunId && item.status !== 'added' ? path(run.baselineRunId) : '';

    const after = item.status !== 'removed' ? path(run.id) : '';

    const diff = changed ? path(run.id, 'diffs') : '';

    const modes = [
        { label: 'Side by side', value: 'side' },
        { label: 'Overlay', value: 'overlay' },
        { label: 'Split', value: 'split' },
        { label: 'Baseline', value: 'baseline' },
        { label: 'Current', value: 'current' },
    ];

    if (changed) {
        modes.push({ label: 'Diff', value: 'diff' });
    }

    return (
        <div className={styles.viewer} ref={root}>
            <Group
                gap="sm"
                wrap="nowrap"
                className={styles.header}
            >

                <ActionIcon
                    component={Link}
                    to={back}
                    aria-label="Close viewer"
                    variant="default"
                >
                    <XIcon />
                </ActionIcon>

                <div style={{ flex: 1, minWidth: 0 }}>

                    <Text
                        fw={600}
                        truncate
                        title={item.url}
                    >
                        {item.url}
                    </Text>

                    <Text
                        size="xs"
                        c="dimmed"
                        truncate
                    >
                        {`${sizeOf(item)}${item.score === undefined ? '' : ' · ' + item.score.toFixed(2) + '% · ' + item.differentPixels?.toLocaleString() + ' pixels'}`}
                    </Text>
                </div>

                <div className={styles.status}>
                    <ComparisonStatusBadge status={item.status} />
                </div>

                <Group gap={6} wrap="nowrap">
                    <ActionIcon
                        aria-label="Previous page"
                        variant="default"
                        disabled={!index}
                        onClick={() => go(-1)}
                    >
                        <CaretLeftIcon />
                    </ActionIcon>

                    <Text
                        size="xs"
                    >
                        {`${index + 1} / ${items.length}`}
                    </Text>

                    <ActionIcon
                        aria-label="Next page"
                        variant="default"
                        disabled={index === items.length - 1}
                        onClick={() => go(1)}
                    >
                        <CaretRightIcon />
                    </ActionIcon>
                </Group>

                <Tooltip label="Open in new tab">
                    <ActionIcon
                        component="a"
                        href={reviewPath(run, item) + query}
                        target="_blank"
                        rel="noopener"
                        aria-label="Open in new tab"
                        variant="default"
                    >
                        <ArrowSquareOutIcon />
                    </ActionIcon>
                </Tooltip>

                {document.fullscreenEnabled && (
                    <ActionIcon
                        variant="default"
                        aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        onClick={toggleFullscreen}
                    >
                        <ArrowsOutIcon />
                    </ActionIcon>
                )}
            </Group>

            <Group gap="sm" justify="space-between">

                {both && (
                    <SegmentedControl
                        size="xs"
                        style={{ maxWidth: '100%', overflowX: 'auto' }}
                        data={modes}
                        value={active}
                        onChange={setMode}
                    />
                )}

                {(active === 'split' || active === 'overlay') && (
                    <OverlaySlider
                        split={active === 'split'}
                        value={value}
                        onChange={setValue}
                    />
                )}

                <Group gap={4}>
                    <ActionIcon
                        variant="default"
                        aria-label="Zoom out"
                        disabled={zoom <= 25}
                        onClick={() => setZoom(zoom - 25)}
                    >
                        −
                    </ActionIcon>

                    <Button
                        variant="subtle"
                        size="compact-sm"
                        onClick={() => setZoom(100)}
                    >
                        {zoom + '%'}
                    </Button>

                    <ActionIcon
                        variant="default"
                        aria-label="Zoom in"
                        disabled={zoom >= 400}
                        onClick={() => setZoom(zoom + 25)}
                    >
                        +
                    </ActionIcon>

                    <Button
                        variant="default"
                        size="compact-sm"
                        onClick={() => setZoom(100)}
                    >
                        Fit
                    </Button>
                </Group>
            </Group>

            {item.status === 'error' ? (
                <Text c="red">{item.message}</Text>
            ) : (
                <ScreenshotFrames
                    key={reviewPath(run, item)}
                    before={before}
                    after={after}
                    diff={diff}
                    mode={active}
                    zoom={zoom}
                    value={value}
                    onChange={setValue}
                />
            )}

            <Group
                justify="space-between"
                gap="xs"
            >
                <Group gap="xs">
                    <Button
                        component="a"
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        variant="default"
                        size="compact-xs"
                    >
                        Visit page ↗
                    </Button>

                    {item.status !== 'error' && Object.entries({ Baseline: before, Current: after, Diff: diff }).map(([name, src]) => src && (
                        <Button
                            key={name}
                            component="a"
                            href={src}
                            download={`${item.urlId}-${name}.png`}
                            variant="subtle"
                            size="compact-xs"
                        >
                            {'↓ ' + name}
                        </Button>
                    ))}
                </Group>

                <Text
                    size="xs"
                    c="dimmed"
                    visibleFrom="sm"
                >
                    ← → Pages · Space Toggle · D Diff · F Fullscreen · Esc Close
                </Text>
            </Group>
        </div>
    );
}
