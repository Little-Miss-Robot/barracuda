import { ActionIcon, Divider, Stack, Tooltip, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import {
    CaretDoubleLeftIcon,
    FishSimpleIcon,
    GaugeIcon,
    GridFourIcon,
    MoonIcon,
    NotepadIcon,
    SunIcon,
    TerminalWindowIcon,
} from '@phosphor-icons/react';
import { ActiveRuns } from '@/ui/components/run/ActiveRuns';
import { Link, useLocation } from 'react-router-dom';

import styles from '@/ui/components/shell/nav.module.css';

function ThemeToggle({ compact }: { compact: boolean }) {
    const { setColorScheme } = useMantineColorScheme();
    const dark = useComputedColorScheme('light') === 'dark';
    const label = dark ? 'Light mode' : 'Dark mode';
    const Icon = dark ? SunIcon : MoonIcon;

    return (
        <Tooltip label={label} disabled={!compact} position="right">
            <UnstyledButton
                className={styles.link}
                aria-label={label}
                onClick={() => setColorScheme(dark ? 'light' : 'dark')}
                mt="auto"
            >
                <span className={styles.icon}><Icon size={22} /></span>

                <span className={styles.label}>{label}</span>
            </UnstyledButton>
        </Tooltip>
    );
}

export function AppNavbar({ compact, toggle, close }: { compact: boolean; toggle: () => void; close: () => void }) {
    const { pathname } = useLocation();

    const links = [
        { path: '/', label: 'Dashboard', icon: GaugeIcon },
        { path: '/projects', label: 'Projects', icon: GridFourIcon },
        { path: '/runs', label: 'Runs', icon: TerminalWindowIcon },
        { path: '/logs', label: 'Logs', icon: NotepadIcon },
    ];

    return (
        <Stack
            mih="100%"
            className={compact ? styles.compact : undefined}
            gap="sm"
            onClick={(event) => {
                if ((event.target as Element).closest('a')) {
                    close();
                }
            }}
        >
            <Link to="/" className={styles.brand} aria-label="Barracuda">
                <span className={styles.icon}>
                    <FishSimpleIcon size={28} weight="fill" />
                </span>

                <span className={styles.label}>Barracuda</span>
            </Link>

            <Divider />

            <Stack gap={4}>
                {links.map(({ path, label, icon: Icon }) => {
                    const active = pathname === path || pathname.startsWith(path + '/');

                    return (
                        <Tooltip
                            key={path}
                            label={label}
                            disabled={!compact}
                            position="right"
                        >
                            <Link
                                className={styles.link}
                                to={path}
                                aria-label={label}
                                aria-current={active ? 'page' : undefined}
                            >
                                <span className={styles.icon}>
                                    <Icon size={22} weight={active ? 'fill' : 'regular'} />
                                </span>

                                <span className={styles.label}>{label}</span>
                            </Link>
                        </Tooltip>
                    );
                })}
            </Stack>

            <ActiveRuns compact={compact} />

            <ThemeToggle compact={compact} />

            <ActionIcon
                visibleFrom="sm"
                variant="default"
                size="lg"
                ml={4}
                className={styles.toggle}
                aria-expanded={!compact}
                onClick={toggle}
                aria-label={compact ? 'Expand navigation' : 'Collapse navigation'}
            >
                <CaretDoubleLeftIcon />
            </ActionIcon>
        </Stack>
    );
}
