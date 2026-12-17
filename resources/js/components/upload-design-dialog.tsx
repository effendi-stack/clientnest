import { FileDropzone } from '@/components/file-dropzone';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    projectId: number;
    maxUploadKb: number;
} & ({ mode: 'new' } | { mode: 'version'; deliverableId: number; title: string; nextVersion: number });

export function UploadDesignDialog(props: Props) {
    const { open, onOpenChange, projectId, maxUploadKb } = props;
    const isVersion = props.mode === 'version';
    const [clientError, setClientError] = useState<string | null>(null);
    const { data, setData, post, processing, progress, errors, reset, clearErrors } = useForm<{
        title: string;
        description: string;
        note: string;
        file: File | null;
    }>({ title: '', description: '', note: '', file: null });

    const close = (next: boolean) => {
        if (processing) return;
        onOpenChange(next);
        if (!next) {
            reset();
            clearErrors();
            setClientError(null);
        }
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const url = isVersion
            ? route('projects.deliverables.versions.store', [projectId, props.deliverableId])
            : route('projects.deliverables.store', projectId);
        post(url, { forceFormData: true, preserveScroll: true, onSuccess: () => close(false) });
    };

    const fileError = clientError ?? errors.file;

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isVersion ? `Upload version ${props.nextVersion}` : 'Upload design'}</DialogTitle>
                    <DialogDescription>
                        {isVersion
                            ? `It replaces the current version of ${props.title} and goes back to the client for review.`
                            : 'The client gets an email to review it, then approves it or asks for changes.'}
                    </DialogDescription>
                </DialogHeader>

                <form id="upload-form" onSubmit={submit} noValidate className="grid gap-5">
                    {!isVersion && (
                        <FormField label="Name" error={errors.title}>
                            {(field) => (
                                <Input
                                    {...field}
                                    autoFocus
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="Homepage"
                                />
                            )}
                        </FormField>
                    )}

                    <FormField label="File" error={fileError}>
                        {(field) => (
                            <FileDropzone
                                file={data.file}
                                maxKb={maxUploadKb}
                                invalid={field['aria-invalid']}
                                describedBy={field['aria-describedby']}
                                onReject={setClientError}
                                onChange={(file) => {
                                    setClientError(null);
                                    clearErrors('file');
                                    setData('file', file);
                                    if (!isVersion && file && !data.title) {
                                        setData((d) => ({ ...d, file, title: prettyTitle(file.name) }));
                                    }
                                }}
                            />
                        )}
                    </FormField>

                    {isVersion ? (
                        <FormField label="What changed?" optional error={errors.note}>
                            {(field) => (
                                <Textarea
                                    {...field}
                                    value={data.note}
                                    onChange={(e) => setData('note', e.target.value)}
                                    placeholder="Made the logo larger and swapped the hero photo, as asked."
                                />
                            )}
                        </FormField>
                    ) : (
                        <FormField label="Notes for the client" optional error={errors.description}>
                            {(field) => (
                                <Textarea
                                    {...field}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="What should they look at first?"
                                />
                            )}
                        </FormField>
                    )}

                    {progress && (
                        <div className="space-y-1.5" role="status" aria-live="polite">
                            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                                <div
                                    className="bg-foreground h-full transition-[width] duration-150"
                                    style={{ width: `${progress.percentage ?? 0}%` }}
                                />
                            </div>
                            <p className="text-muted-foreground tabular text-xs">Uploading… {progress.percentage ?? 0}%</p>
                        </div>
                    )}
                </form>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => close(false)} disabled={processing}>
                        Cancel
                    </Button>
                    <Button type="submit" form="upload-form" disabled={processing || !data.file}>
                        {processing && <LoaderCircle className="animate-spin" />}
                        {isVersion ? `Upload version ${props.nextVersion}` : 'Upload design'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** "homepage_v3-final.png" → "Homepage v3 final" */
function prettyTitle(filename: string) {
    const base = filename
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
    return base.charAt(0).toUpperCase() + base.slice(1);
}
