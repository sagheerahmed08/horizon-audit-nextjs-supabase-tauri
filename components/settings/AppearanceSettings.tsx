"use client"

import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { SectionHeader } from "./SectionHeader"
import { Paintbrush, ChevronDown } from "lucide-react"
import type { ThemePreference } from "@/lib/theme-preferences"

interface AppearanceSettingsProps {
  theme: ThemePreference
  onThemeChange: (value: ThemePreference) => void
  mounted: boolean
}

export function AppearanceSettings({ theme, onThemeChange, mounted }: AppearanceSettingsProps) {
  return (
    <Card className="border border-border/80 bg-card p-6">
      <Collapsible >
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={Paintbrush}
            title="Appearance"
            description="Choose how the dashboard looks on your device."
          />
          <CollapsibleTrigger className="rounded-full p-2 text-muted-foreground transition hover:bg-muted/40 data-[state=open]:rotate-180" aria-label="Toggle appearance settings">
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="space-y-4">
          <div>
            <Label htmlFor="settings-theme">Theme</Label>
            <Select
              value={mounted ? theme : "system"}
              onValueChange={(value: ThemePreference) => onThemeChange(value)}
            >
              <SelectTrigger id="settings-theme" className="mt-2">
                <SelectValue placeholder="Select theme" />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border">
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="syst
separate client base, integrate with quotation and invocing


1.file number
2.name
3.address
4.pan
5.Father name
6.Dob
7.ph no
8.last file (year)
9.fees

em">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
