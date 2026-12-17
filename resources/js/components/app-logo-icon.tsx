import { SVGAttributes } from 'react';

// A proof frame with a feedback pin: the product in one mark.
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path
                fillRule="evenodd"
                d="M7 4h12.5a8.5 8.5 0 0 0 0 4H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-9.5a8.5 8.5 0 0 0 4-2V25a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Zm3 9h8v3h-8v-3Zm0 6h12v3H10v-3Z"
            />
            <circle cx="26" cy="7" r="5" className="fill-markup" />
        </svg>
    );
}
