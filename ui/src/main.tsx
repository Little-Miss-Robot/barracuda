import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '@/ui/App';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';

import { createTheme, MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';

const root = document.getElementById('root');

if (!root) {
    throw new Error('Root element is missing.');
}

const theme = createTheme({
    primaryColor: 'primary',
    primaryShade: { light: 7, dark: 5 },
    black: '#111',
    defaultRadius: 'md',
    colors: {
        primary: [
            '#f1f0ff',
            '#dfdef4',
            '#bcbae2',
            '#9794d0',
            '#7773c0',
            '#635fb7',
            '#5954b4',
            '#49459f',
            '#403d8f',
            '#36347f',
        ],
        dark: [
            '#e5e8f3',
            '#cdd2e3',
            '#a6aec5',
            '#828ba5',
            '#515b75',
            '#394159',
            '#2a3044',
            '#202638',
            '#191e2d',
            '#111521',
        ],
        gray: [
            '#f6f7fb',
            '#ebedf5',
            '#e2e5ef',
            '#d6dbe8',
            '#bac2d5',
            '#8590a7',
            '#606b82',
            '#49546d',
            '#343d52',
            '#252e42',
        ],
    },
});

const queryClient = new QueryClient();

createRoot(root).render(
    <QueryClientProvider client={queryClient}>
        <StrictMode>
            <BrowserRouter>
                <MantineProvider theme={theme} defaultColorScheme="light">
                    <ModalsProvider>
                        <Notifications />

                        <App />
                    </ModalsProvider>
                </MantineProvider>
            </BrowserRouter>
        </StrictMode>
    </QueryClientProvider>,
);
