"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { SectionHeader } from "./SectionHeader"
import { Building, ChevronDown } from "lucide-react"

interface BusinessTypesProps {
  types: string[]
  canManage: boolean
  onAdd: (value: string) => Promise<boolean> | boolean
  onRemove: (index: number) => Promise<boolean> | boolean
}

export function BusinessTypes({ types, canManage, onAdd, onRemove }: BusinessTypesProps) {
  const [newType, setNewType] = useState("")
  const [adding, setAdding] = useState(false)
  const [removingIndex, setRemovingIndex] = useState<number | null>(null)

  const handleAdd = async () => {
    if (!newType.trim()) return
    try {
      setAdding(true)
      const result = await onAdd(newType)
      if (result) {
        setNewType("")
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
            icon={Building}
            title="Business types"
            description="Manage the list of business categories available when creating clients."
          />
          <CollapsibleTrigger className="rounded-full p-2 text-muted-foreground transition hover:bg-muted/40 data-[state=open]:rotate-180" aria-label="Toggle business types">
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="space-y-4">
          <TooltipProvider>
            <div className="flex flex-wrap gap-2">
              {types.length === 0 && <span className="text-sm text-muted-foreground">No business types configured yet.</span>}
              {types.map((type, index) => (
                <Tooltip key={`${type}-${index}`}>
                  <TooltipTrigger asChild>
                    <Badge
                      variant="secondary"
                      className="flex items-center gap-2 bg-muted/40 text-foreground"
                    >
                      {type}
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
                placeholder="Add a new business type"
                value={newType}
                onChange={(event) => setNewType(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    void handleAdd()
                  }
                }}
              />
              <Button type="button" onClick={() => void handleAdd()} disabled={!newType.trim() || adding}>
                {adding ? "Adding..." : "Add"}
              </Button>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
