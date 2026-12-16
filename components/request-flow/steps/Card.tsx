import { cn } from '@/lib/utils';
import React from 'react'

interface CardProps {
    header?: React.ReactNode;
    content?: React.ReactNode;
    className?: string;
    headerClassName?: string;
}

export default function RequestFlowStepCard({ header, content, className,headerClassName }: CardProps) {
    return (
        <div className={cn('w-full min-w-0 bg-background flex flex-col gap-3 sm:gap-4 lg:gap-6', className)}>
            <div className={cn('w-full flex flex-col gap-3 md:flex-row md:items-center md:justify-between border border-primary/75 rounded-2xl bg-linear-to-r from-primary/10 via-background to-primary/10 p-3.5 sm:p-4 lg:p-5',headerClassName)}>
                {header}
            </div>
            <div className='w-full min-w-0 flex flex-col gap-y-4 sm:gap-y-6'>
                {content}
            </div>
        </div>
    )
}
