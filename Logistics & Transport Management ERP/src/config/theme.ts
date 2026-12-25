export const STATUS_COLORS = {
  booked: { bg: 'bg-[#326FBD]/12', text: 'text-[#326FBD] dark:text-[#7EB2F0]', border: 'border-[#326FBD]/25', hex: '#326FBD' },
  awaiting_pickup: { bg: 'bg-[#B77D1D]/12', text: 'text-[#B77D1D] dark:text-[#F0BA5D]', border: 'border-[#B77D1D]/25', hex: '#B77D1D' },
  picked_up: { bg: 'bg-[#4778B5]/12', text: 'text-[#4778B5] dark:text-[#86B4EC]', border: 'border-[#4778B5]/25', hex: '#4778B5' },
  at_hub: { bg: 'bg-[#7864AE]/12', text: 'text-[#7864AE] dark:text-[#B5A5E3]', border: 'border-[#7864AE]/25', hex: '#7864AE' },
  loading: { bg: 'bg-[#BA6D30]/12', text: 'text-[#BA6D30] dark:text-[#EBA26A]', border: 'border-[#BA6D30]/25', hex: '#BA6D30' },
  in_transit: { bg: 'bg-[#16849B]/12', text: 'text-[#16849B] dark:text-[#66C4D8]', border: 'border-[#16849B]/25', hex: '#16849B' },
  out_for_delivery: { bg: 'bg-[#287B9E]/12', text: 'text-[#287B9E] dark:text-[#74C0E0]', border: 'border-[#287B9E]/25', hex: '#287B9E' },
  delivered: { bg: 'bg-[#19824E]/12', text: 'text-[#19824E] dark:text-[#64C996]', border: 'border-[#19824E]/25', hex: '#19824E' },
  delayed: { bg: 'bg-[#B97A18]/12', text: 'text-[#B97A18] dark:text-[#EDB65C]', border: 'border-[#B97A18]/25', hex: '#B97A18' },
  failed_delivery: { bg: 'bg-[#C74343]/12', text: 'text-[#C74343] dark:text-[#F08888]', border: 'border-[#C74343]/25', hex: '#C74343' },
  returned: { bg: 'bg-[#8B697D]/12', text: 'text-[#8B697D] dark:text-[#C9A8BB]', border: 'border-[#8B697D]/25', hex: '#8B697D' },
  maintenance: { bg: 'bg-[#A86C3A]/12', text: 'text-[#A86C3A] dark:text-[#DCA574]', border: 'border-[#A86C3A]/25', hex: '#A86C3A' },
  cancelled: { bg: 'bg-[#878C98]/15', text: 'text-[#5E6470] dark:text-[#B4BAC6]', border: 'border-[#878C98]/30', hex: '#878C98' },
} as const

export type SemanticStatusKey = keyof typeof STATUS_COLORS
