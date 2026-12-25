import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeLabelProps {
  value: string;
  height?: number;
  className?: string;
}

export function BarcodeLabel({ value, height = 38, className }: BarcodeLabelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format: 'CODE128',
          height,
          width: 1.4,
          displayValue: true,
          fontSize: 11,
          margin: 4,
          background: '#FFFFFF',
          lineColor: '#243522',
        });
      } catch {
        // Fallback silently for invalid barcode strings
      }
    }
  }, [value, height]);

  return (
    <div className={className}>
      <svg ref={svgRef} className="max-w-full rounded-[4px] border border-border bg-white p-1" />
    </div>
  );
}
