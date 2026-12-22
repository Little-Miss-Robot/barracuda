import { ComparisonPage } from '@/ui/pages/ComparisonPage';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@mantine/core';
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
    return (
        <AppShell
            padding="xl"
            withBorder={false}
            navbar={{
                width: 62,
                breakpoint: 'sm',
            }}
        >
            <AppShell.Navbar p="xs">
                <AppNavbar />
            </AppShell.Navbar>
            <AppShell.Main className={classes.main}>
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
            </AppShell.Main>
        </AppShell>
    );
}
