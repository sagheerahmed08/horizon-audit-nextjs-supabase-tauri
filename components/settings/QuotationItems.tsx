"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { SectionHeader } from "./SectionHeader"
import { FileText, ChevronDown } from "lucide-react"

interface QuotationItemsProps {
  items: string[]
  canManage: boolean
  onAdd: (value: string) => Promise<boolean> | boolean
  onRemove: (index: number) => Promise<boolean> | boolean
}

export function QuotationItems({ items, canManage, onAdd, onRemove }: QuotationItemsProps) {
  const [newItem, setNewItem] = useState("")
  const [adding, setAdding] = useState(false)
  const [removingIndex, setRemovingIndex] = useState<number | null>(null)

  const handleAdd = async () => {
    if (!newItem.trim()) return
    try {
      setAdding(true)
      const result = await onAdd(newItem)
      if (result) {
        setNewItem("")
      }
    } finally {
      setAdding(false)
    }
  }

  const handleRemove = async (index: number) => {
    try {
      setRemovingIndex(index)
      await onRemove(index)
    } finally {
      setRemovingIndex((current) => (current === index ? null : current))
    }
  }

  return (
    <Card className="border border-border/80 bg-card p-6">
      <Collapsible >
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={FileText}
            title="Quotation Items"
            description="Manage the list of default items available when creating quotations."
          />
          <CollapsibleTrigger className="rounded-full p-2 text-muted-foreground transition hover:bg-muted/40 data-[state=open]:rotate-180" aria-label="Toggle quotation items">
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="space-y-4">
          <TooltipProvider>
            <div className="flex flex-wrap gap-2">
              {items.length === 0 && <span className="text-sm text-muted-foreground">No quotation items configured yet.</span>}
              {items.map((item, index) => (
                <Tooltip key={`${item}-${index}`}>
                  <TooltipTrigger asChild>
                    <Badge
                      variant="secondary"
                      className="flex items-center gap-2 bg-muted/40 text-foreground"
                    >
                      {item}
                      {canManage && (
                        <button
                          type="button"
                          className="text-xs text-muted-foreground transition hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={removingIndex === index || adding}
                          onClick={(event) => {
                            event.stopPropagation()
                            void handleRemove(index)
                          }}
                        >
                          {removingIndex === index ? "Removing..." : "Remove"}
                        </button>
                      )}
                    </Badge>
                  </TooltipTrigger>
                  {canManage && <TooltipContent>Click remove to delete</TooltipContent>}
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>

          {canManage && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Add a new quotation item (e.g., GST Filing)"
                value={newItem}
                onChange={(event) => setNewItem(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    void handleAdd()
                  }
                }}
              />
              <Button type="button" onClick={() => void handleAdd()} disabled={!newItem.trim() || adding}>
                {adding ? "Adding..." : "Add"}
              </Button>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

