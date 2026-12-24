import { Text, Group, ActionIcon, Tooltip } from '@mantine/core';
import { ArrowSquareOutIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router-dom';
import { imagePath, parsePageUrl } from '@/ui/format';
import type { PageComparison, Run } from '@/ui/types';
import { ComparisonStatusBadge } from '@/ui/components/entities/ComparisonStatusBadge';
import { reviewPath, sizeOf } from '@/ui/components/comparisons/review';
import styles from '@/ui/components/comparisons/review.module.css';

export function ComparisonCard({ run, comparison: item }: { run: Run; comparison: PageComparison }) {
    const to = reviewPath(run, item) + useLocation().search;
    const source = item.status === 'removed' ? run.baselineRunId : run.id;
    const url = parsePageUrl(item.url);
    const display = url && url.host === parsePageUrl(run.url)?.host ? url.pathname + url.search : item.url;

    return (
        <div className={styles.card}>
            <Link to={to} className={styles.row} title={item.url}>
                {source && item.status !== 'error'
                    ? (
                        <img
                            loading="lazy"
                            decoding="async"
                            alt=""
                            src={imagePath(source, item.urlId, 'images', item.resolution, true)}
                        />
                    )
                    : <span />}

                <div style={{ minWidth: 0 }}>
                    <Text truncate fw={600}>{display}</Text>

                    <Group gap="sm" mt={4}>
                        <Text size="xs" c="dimmed">{sizeOf(item)}</Text>

                        <ComparisonStatusBadge status={item.status} />
                    </Group>

                    {item.message && <Text size="xs" c="red" lineClamp={2}>{item.message}</Text>}
                </div>

                <Text fw={600} ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>{item.score === undefined ? '—' : item.score.toFixed(2) + '%'}</Text>

                <CaretRightIcon />
            </Link>

            <Tooltip label="Open in new tab">
                <ActionIcon
                    component={Link}
                    to={to}
                    target="_blank"
                    rel="noopener"
                    aria-label="Open in new tab"
                    variant="subtle"
                >
                    <ArrowSquareOutIcon size={20} />
                </ActionIcon>
            </Tooltip>
        </div>
    );
}
