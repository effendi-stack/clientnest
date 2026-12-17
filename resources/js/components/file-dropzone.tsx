import { formatBytes } from '@/lib/format';
import { cn } from '@/lib/utils';
import { FileText, UploadCloud, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type DragEvent } from 'react';

const ACCEPT = '.png,.jpg,.jpeg,.webp,.gif,.pdf';
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

interface FileDropzoneProps {
    file: File | null;
    onChange: (file: File | null) => void;
    maxKb: number;
    invalid?: boolean;
    describedBy?: string;
    onReject?: (message: string) => void;
}

/** Drag a file in, or press the button to choose one. Shows a preview before uploading. */
export function FileDropzone({ file, onChange, maxKb, invalid, describedBy, onReject }: FileDropzoneProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!file || !file.type.startsWith('image/')) {
            setPreview(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const accept = (candidate: File | undefined) => {
        if (!candidate) return;
        if (!ACCEPTED_TYPES.includes(candidate.type)) {
            onReject?.('Upload a PNG, JPG, WebP, GIF or PDF.');
            return;
        }
        if (candidate.size > maxKb * 1024) {
            onReject?.(`That file is ${formatBytes(candidate.size)}. The limit is ${Math.round(maxKb / 1024)} MB.`);
            return;
        }
        onChange(candidate);
    };

    const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragging(false);
        accept(e.dataTransfer.files[0]);
    };

    if (file) {
        return (
            <div className="bg-muted/40 flex items-center gap-3 rounded-lg border p-3">
                <div className="bg-background flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border">
                    {preview ? (
                        <img src={preview} alt="" className="size-full object-cover" />
                    ) : (
                        <FileText className="text-muted-foreground size-6" />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <p className="text-muted-foreground tabular text-xs">{formatBytes(file.size)}</p>
                </div>
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-md p-1.5"
                    aria-label={`Remove ${file.name}`}
                >
                    <X className="size-4" />
                </button>
            </div>
        );
    }

    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors',
                dragging ? 'border-foreground bg-accent' : 'border-border',
                invalid && !dragging && 'border-destructive/60',
            )}
        >
            <UploadCloud className="text-muted-foreground size-7" aria-hidden="true" />
            <p className="text-sm">
                Drag a file here, or{' '}
                <button type="button" onClick={() => inputRef.current?.click()} className="font-medium underline underline-offset-4">
                    choose one
                </button>
            </p>
            <p className="text-muted-foreground text-xs">PNG, JPG, WebP, GIF or PDF, up to {Math.round(maxKb / 1024)} MB</p>
            <input
                ref={inputRef}
                id={inputId}
                type="file"
                accept={ACCEPT}
                className="sr-only"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(e) => {
                    accept(e.target.files?.[0]);
                    e.target.value = '';
                }}
            />
        </div>
    );
}
