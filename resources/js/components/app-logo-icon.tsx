import { SVGAttributes } from 'react';

// The ClientNest mark: a nest holding a red feedback pin. The tile takes currentColor,
// so it follows the theme; the pin is always markup red.
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
            <rect width="32" height="32" rx="8" fill="currentColor" />
            <path d="M6.5 14.5a9.5 9.5 0 0 0 19 0" fill="none" stroke="var(--logo-nest, #fff)" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M10.6 21.4h10.8" fill="none" stroke="var(--logo-nest, #fff)" strokeWidth="2" strokeLinecap="round" opacity=".55" />
            <circle cx="16" cy="12.5" r="4.6" className="fill-markup" />
        </svg>
    );
}
