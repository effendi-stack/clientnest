import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useId, type ReactNode } from 'react';

export interface FieldControlProps {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
}

interface FormFieldProps {
    label: string;
    hint?: string;
    error?: string;
    optional?: boolean;
    className?: string;
    children: (control: FieldControlProps) => ReactNode;
}

/**
 * Label, control, hint and error in one place, wired for screen readers.
 *
 * <FormField label="Project name" error={errors.name}>
 *     {(field) => <Input {...field} value={data.name} onChange={...} />}
 * </FormField>
 */
export function FormField({ label, hint, error, optional, className, children }: FormFieldProps) {
    const id = useId();
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
        <div className={cn('grid gap-2', className)}>
            <Label htmlFor={id} className="flex items-baseline gap-1.5">
                {label}
                {optional && <span className="text-muted-foreground text-xs font-normal">Optional</span>}
            </Label>
            {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
            {hint && !error && (
                <p id={hintId} className="text-muted-foreground text-xs">
                    {hint}
                </p>
            )}
            <InputError id={errorId} message={error} />
        </div>
    );
}
