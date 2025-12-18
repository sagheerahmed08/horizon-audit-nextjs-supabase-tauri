"use client"

import { useState, useCallback, useRef } from "react"

interface EditingCell {
  clientId: number
  field: string
  value: any
}

interface UseTaxEditingOptions {
  onSave?: (clientId: number, field: string, value: any, isYearField: boolean) => Promise<void>
}

export function useTaxEditing(options: UseTaxEditingOptions = {}) {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null)
  const [tempValue, setTempValue] = useState<string>("")
  const [savingCells, setSavingCells] = useState<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)

  const startEditing = useCallback((clientId: number, field: string, currentValue: any, formattedValue?: string) => {
    const valueToEdit = formattedValue ?? currentValue?.toString() ?? ""
    setEditingCell({ clientId, field, value: currentValue })
    setTempValue(valueToEdit)
  }, [])

  const stopEditing = useCallback(() => {
    setEditingCell(null)
    setTempValue("")
  }, [])

  const isEditing = useCallback(
    (clientId: number, field: string): boolean => {
      return editingCell?.clientId === clientId && editingCell?.field === field
    },
    [editingCell],
  )

  const saveEdit = useCallback(
    async (
      clientId: number,
      field: string,
      value: string | undefined,
      isYearField: boolean = false,
    ): Promise<boolean> => {
      if (!editingCell || editingCell.clientId !== clientId || editingCell.field !== field) {
        return false
      }

      const incomingValue = value ?? tempValue
      const previousValue =
        editingCell.value === null || editingCell.value === undefined
          ? ""
          : editingCell.value.toString()

      // Only save if value changed
      if (incomingValue === previousValue) {
        stopEditing()
        return false
      }

      const saveKey = `${isYearField ? "year" : "client"}-${clientId}-${field}`
      setSavingCells((prev) => new Set(prev).add(saveKey))

      try {
        if (options.onSave) {
          await options.onSave(clientId, field, incomingValue, isYearField)
        }
        stopEditing()
        return true
      } catch (error) {
        console.error("Error saving edit:", error)
        throw error
      } finally {
        setSavingCells((prev) => {
          const next = new Set(prev)
          next.delete(saveKey)
          return next
        })
      }
    },
    [editingCell, tempValue, stopEditing, options],
  )

  const isSaving = useCallback(
    (clientId: number, field: string, isYearField: boolean = false): boolean => {
      const saveKey = `${isYearField ? "year" : "client"}-${clientId}-${field}`
      return savingCells.has(saveKey)
    },
    [savingCells],
  )

  return {
    editingCell,
    tempValue,
    setTempValue,
    inputRef,
    startEditing,
    stopEditing,
    isEditing,
    saveEdit,
    isSaving,
  }
}




