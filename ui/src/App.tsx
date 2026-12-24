import { ComparisonPage } from '@/ui/pages/ComparisonPage';
import { Route, Routes } from 'react-router-dom';
import { useDisclosure, useLocalStorage, useMediaQuery, useReducedMotion } from '@mantine/hooks';
import { AppShell, Burger, Container, Group, Text, useMantineTheme } from '@mantine/core';
import { AppNavbar } from '@/ui/components/shell/AppNavbar';
import { ProjectOverviewPage } from '@/ui/pages/ProjectOverviewPage';
import { NotFoundPage } from '@/ui/pages/NotFoundPage';
import { ProjectPage } from '@/ui/pages/ProjectPage';
import { ProjectSettingsPage } from '@/ui/pages/ProjectSettingsPage';
import { RunPage } from '@/ui/pages/RunPage';
import { RunOverviewPage } from '@/ui/pages/RunOverviewPage';
import classes from '@/ui/App.module.css';
import { DashboardPage } from '@/ui/pages/DashboardPage';
import { LogsPage } from '@/ui/pages/LogsPage';

export function App() {
    const [opened, { toggle, close }] = useDisclosure();
    const [collapsed, setCollapsed] = useLocalStorage({ key: 'compactNavigation', defaultValue: false });
    const desktop = useMediaQuery('(min-width: ' + useMantineTheme().breakpoints.sm + ')');
    const reducedMotion = useReducedMotion();
    const compact = collapsed && !!desktop;

    return (
        <AppShell
            padding={{ base: 'sm', sm: 'xl' }}
            transitionDuration={reducedMotion ? 0 : 240}
            transitionTimingFunction="cubic-bezier(0.22, 0.75, 0.25, 1)"
            header={{ height: { base: 54, sm: 0 } }}
            withBorder={false}
            navbar={{
                width: compact ? 68 : 220,
                collapsed: { mobile: !opened },
                breakpoint: 'sm',
            }}
        >
            <AppShell.Header hiddenFrom="sm">
                <Group h="100%" px="sm">
                    <Burger
                        opened={opened}
                        onClick={toggle}
                        aria-label="Toggle navigation"
                        size="sm"
                    />

                    <Text fw={700}>Barracuda</Text>
                </Group>
            </AppShell.Header>

            <AppShell.Navbar p="xs" style={{ overflowY: 'auto', overflowX: 'hidden', transitionProperty: 'width, transform, top, height' }}>
                <AppNavbar compact={compact} toggle={() => setCollapsed(!collapsed)} close={close} />
            </AppShell.Navbar>

            <AppShell.Main className={classes.main}>
                <Container size={1440} px={0}>
                    <Routes>
                        <Route path="/" element={<DashboardPage />} />

                        <Route path="/projects" element={<ProjectOverviewPage />} />

                        <Route path="/projects/:urlId" element={<ProjectPage />} />

                        <Route path="/projects/:urlId/settings" element={<ProjectSettingsPage />} />

                        <Route path="/runs" element={<RunOverviewPage />} />

                        <Route path="/logs" element={<LogsPage />} />

                        <Route path="/runs/:runId" element={<RunPage />} />

                        <Route path="/runs/:runId/comparisons/:urlId/:size" element={<ComparisonPage />} />

                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </Container>
            </AppShell.Main>
        </AppShell>
    );
}
