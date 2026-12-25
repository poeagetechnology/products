import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeViewProps {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  className?: string;
}

export const BarcodeView: React.FC<BarcodeViewProps> = ({
  value,
  height = 36,
  width = 1.4,
  displayValue = true,
  className,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        height,
        width,
        displayValue,
        fontSize: 10,
        margin: 2,
        background: 'transparent',
        lineColor: '#1a1a1a',
      });
    } catch {
      // Fallback silently if barcode value has unsupported chars
    }
  }, [value, height, width, displayValue]);

  return <svg ref={svgRef} className={className} aria-label={`Barcode ${value}`} />;
};
