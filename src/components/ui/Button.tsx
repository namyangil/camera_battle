import { ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost';
    fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', fullWidth, ...props }, ref) => {
        return (
            <button
                ref={ref}
                className={cn(
                    'toss-button flex items-center justify-center font-semibold text-lg transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100',
                    variant === 'primary' && 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-active)]',
                    variant === 'secondary' && 'bg-[var(--color-grey-200)] text-[var(--color-grey-800)] hover:bg-[var(--color-grey-300)]',
                    variant === 'ghost' && 'bg-transparent text-[var(--color-grey-700)] hover:bg-[var(--color-grey-100)]',
                    fullWidth && 'w-full',
                    className
                )}
                {...props}
            />
        );
    }
);

Button.displayName = 'Button';

export { Button };
