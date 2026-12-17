import { Toaster as Sonner, type ToasterProps } from 'sonner';

// Toasts follow the app's tokens, so they match light and dark mode without extra theming.
export function Toaster(props: ToasterProps) {
    return (
        <Sonner
            position="bottom-right"
            closeButton
            toastOptions={{
                classNames: {
                    toast: 'group !bg-popover !text-popover-foreground !border-border !shadow-lg !rounded-lg !font-sans',
                    description: '!text-muted-foreground',
                    actionButton: '!bg-primary !text-primary-foreground',
                    cancelButton: '!bg-muted !text-muted-foreground',
                    closeButton: '!bg-popover !border-border !text-muted-foreground',
                    success: '[&_[data-icon]]:!text-approved',
                    error: '[&_[data-icon]]:!text-destructive',
                    warning: '[&_[data-icon]]:!text-changes',
                },
            }}
            {...props}
        />
    );
}
