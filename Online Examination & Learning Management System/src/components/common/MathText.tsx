import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { cn } from '@/utils';

interface MathTextProps {
  expression: string;
  displayMode?: boolean;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = ({ expression, displayMode = false, className }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(expression, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return expression;
    }
  }, [expression, displayMode]);

  return (
    <span
      className={cn('inline-block max-w-full overflow-x-auto align-middle', displayMode && 'block my-2 text-center', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
