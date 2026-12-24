import { useQueryClient } from '@tanstack/react-query';
import { ProjectLink } from '@/ui/components/project/ProjectLink';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, deleteProject, getProject, messageFrom, updateProject } from '@/ui/api';
import { ProjectSettingsForm, type ProjectSettingsInput } from '@/ui/components/ProjectSettingsForm';
import { ErrorAlert, LoadingState, MissingResource } from '@/ui/components/Status';
import type { Project } from '@/ui/types';
import Module from '@/ui/components/Module';

export function ProjectSettingsPage() {
    const { urlId = '' } = useParams();
    const navigate = useNavigate();
    const client = useQueryClient();
    const [project, setProject] = useState<Project | null>(null);
    const [missing, setMissing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [removing, setRemoving] = useState(false);

    useEffect(() => {
        let cancelled = false;

        setProject(null);
        setMissing(false);
        setError(null);

        getProject(urlId)
            .then((nextProject) => {
                if (!cancelled) {
                    setProject(nextProject);
                }
            })
            .catch((reason: unknown) => {
                if (cancelled) {
                    return;
                }

                if (reason instanceof ApiError && reason.status === 404) {
                    setMissing(true);

                    return;
                }

                setError(messageFrom(reason));
            });

        return () => {
            cancelled = true;
        };
    }, [urlId]);

    useEffect(() => {
        document.title = `${project ? `Settings · ${project.name}` : missing ? 'Not found' : 'Settings'} · Barracuda`;
    }, [project, missing]);

    if (missing) {
        return <MissingResource title="Not found" message="That project could not be found." />;
    }

    if (!project) {
        return error ? <ErrorAlert message={error} /> : <LoadingState label="Loading settings…" />;
    }

    async function onSave(input: ProjectSettingsInput) {
        setSaving(true);
        setError(null);

        try {
            const saved = await updateProject(project!.urlId, input);
            setProject(saved);
            client.setQueryData(['projects', saved.urlId], saved);
            void client.invalidateQueries({ queryKey: ['projects'], exact: true });
        } catch (reason) {
            setError(messageFrom(reason));
        } finally {
            setSaving(false);
        }
    }

    async function onRemove() {
        setRemoving(true);
        setError(null);

        try {
            await deleteProject(project!.urlId);
            void client.invalidateQueries({ queryKey: ['projects'] });
            void client.invalidateQueries({ queryKey: ['listedRuns'] });
            navigate('/projects');
        } catch (reason) {
            setError(messageFrom(reason));
            setRemoving(false);
        }
    }

    return (
        <Module
            title={project.name + ' settings'}
            parents={[
                { label: 'Projects', to: '/projects' },
                { label: project.name, to: '/projects/' + project.urlId },
            ]}
            current="Settings"
            subtitle={<ProjectLink url={project.url} />}
        >
            <ProjectSettingsForm
                project={project}
                saving={saving}
                removing={removing}
                error={error}
                onSave={onSave}
                onRemove={onRemove}
                clearError={() => setError(null)}
            />
        </Module>
    );
}
