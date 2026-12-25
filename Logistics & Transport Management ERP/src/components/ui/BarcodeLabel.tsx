import { useEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

interface BarcodeLabelProps {
  value: string
  height?: number
  width?: number
  displayValue?: boolean
  className?: string
}

export function BarcodeLabel({
  value,
  height = 42,
  width = 1.4,
  displayValue = true,
  className,
}: BarcodeLabelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (!svgRef.current || !value) return
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        width,
        height,
        displayValue,
        fontSize: 11,
        font: 'IBM Plex Mono',
        margin: 4,
        background: '#ffffff',
        lineColor: '#162638',
      })
    } catch {
      // ignore invalid barcode chars
    }
  }, [value, height, width, displayValue])

  return (
    <div className={className}>
      <svg ref={svgRef} className="max-w-full rounded bg-white" />
    </div>
  )
}
