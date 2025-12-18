import * as React from "react"
import { Button } from "@/components/ui/button"
import { Eye, Pencil, Trash2, Printer, MoreVertical, ShieldCheck } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"

export interface TableAction {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost"
  disabled?: boolean
  requiresConfirm?: boolean
  confirmTitle?: string
  confirmDescription?: string
}

interface TableActionsProps {
  actions: TableAction[]
  variant?: "buttons" | "dropdown"
  className?: string
}

const getDefaultIcon = (label: string): React.ReactNode | undefined => {
  const lowerLabel = label.toLowerCase()
  if (lowerLabel.includes("view") || lowerLabel.includes("details")) {
    return <Eye className="h-4 w-4" />
  }
  if (lowerLabel.includes("edit")) {
    return <Pencil className="h-4 w-4" />
  }
  if (lowerLabel.includes("delete") || lowerLabel.includes("remove")) {
    return <Trash2 className="h-4 w-4" />
  }
  if (lowerLabel.includes("print")) {
    return <Printer className="h-4 w-4" />
  }
  if (lowerLabel.includes("manage") || lowerLabel.includes("access")) {
    return <ShieldCheck className="h-4 w-4" />
  }
  return undefined
}

export function TableActions({ actions, variant = "buttons", className }: TableActionsProps) {
  if (actions.length === 0) return null

  // Filter out disabled actions for dropdown
  const enabledActions = actions.filter((a) => !a.disabled)

  if (variant === "dropdown" || (variant === "buttons" && enabledActions.length > 3)) {
    return (
      <div className={cn("flex items-center justify-end", className)}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Actions">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {actions.map((action, index) => {
              if (action.disabled) return null

              const icon = action.icon || getDefaultIcon(action.label)

              if (action.requiresConfirm) {
                return (
                  <AlertDialog key={index}>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        className={cn(
                          "cursor-pointer",
                          action.variant === "destructive" && "text-destructive focus:text-destructive"
                        )}
                        onSelect={(e) => {
                          e.preventDefault()
                        }}
                      >
                        {icon && <span className="mr-2">{icon}</span>}
                        {action.label}
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{action.confirmTitle || `Confirm ${action.label}`}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {action.confirmDescription || `Are you sure you want to ${action.label.toLowerCase()}? This action cannot be undone.`}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={action.onClick}
                          className={cn(
                            action.variant === "destructive" &&
                              "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          )}
                        >
                          {action.label}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )
              }

              return (
                <DropdownMenuItem
                  key={index}
                  onClick={action.onClick}
                  className={cn(
                    "cursor-pointer",
                    action.variant === "destructive" && "text-destructive focus:text-destructive"
                  )}
                >
                  {icon && <span className="mr-2">{icon}</span>}
                  {action.label}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
  }

  // Render as individual buttons
  return (
    <div className={cn("flex items-center justify-end gap-1", className)}>
      {actions.map((action, index) => {
        if (action.disabled) return null

        const icon = action.icon || getDefaultIcon(action.label)
        const isDestructive = action.variant === "destructive" || action.label.toLowerCase().includes("delete")
        const buttonVariant = isDestructive ? "destructive" : "outline"

        // For outline buttons (View, Edit), use muted colors. Destructive buttons use their variant styling
        const buttonClassName = isDestructive
          ? "h-8 w-8 p-0"
          : "h-8 w-8 p-0 text-muted-foreground border-border hover:bg-accent hover:text-accent-foreground"

        const button = (
          <Button
            key={index}
            variant={buttonVariant}
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              if (!action.requiresConfirm) {
                action.onClick()
              }
            }}
            className={buttonClassName}
            title={action.label}
            disabled={action.disabled}
          >
            {icon}
          </Button>
        )

        if (action.requiresConfirm) {
          return (
            <AlertDialog key={index}>
              <AlertDialogTrigger asChild>{button}</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{action.confirmTitle || `Confirm ${action.label}`}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {action.confirmDescription || `Are you sure you want to ${action.label.toLowerCase()}? This action cannot be undone.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={action.onClick}
                    className={cn(
                      action.variant === "destructive" &&
                        "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    )}
                  >
                    {action.label}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )
        }

        return button
      })}
    </div>
  )
}

