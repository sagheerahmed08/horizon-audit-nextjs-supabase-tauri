import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SopSearchBarProps } from "./types"

export function SOPSearchBar({ value, onChange, placeholder, className }: SopSearchBarProps) {
  return (
    <Input
      value={value}
      onChange={onChange}
      placeholder={placeholder ?? "Search SOPs"}
      className={cn("w-full", className)}
      aria-label="Search SOPs"
    />
  )
}

