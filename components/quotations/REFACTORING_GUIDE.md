# Quotations Module Refactoring Guide

## Overview
This guide outlines the refactoring of `components/quotations-view.tsx` (2079 lines) into a modular, maintainable structure.

## Completed ✅

1. **Icons Extracted** (`components/quotations/icons.tsx`)
   - All icon components moved to a dedicated file

2. **Print Utilities** (`lib/quotations/print-utils.ts`)
   - `generatePrintHTML()` extracted
   - `openPrintDialog()` helper created

3. **Custom Hooks Created**
   - `useQuotations.ts` - Parallel data fetching, real-time sync
   - `useQuotationFilters.ts` - Filtering logic with memoization

## Structure

```
components/quotations/
├── QuotationsView.tsx        # Main orchestrator (200-300 lines)
├── QuotationFilters.tsx      # Filter UI component
├── QuotationTable.tsx        # Table display component
├── QuotationForm.tsx         # Form for create/edit
├── QuotationPreview.tsx      # Preview sidebar component
├── QuotationViewDialog.tsx   # View-only dialog
├── hooks/
│   ├── useQuotations.ts      # ✅ Data fetching
│   ├── useQuotationFilters.ts # ✅ Filtering logic
│   └── useQuotationForm.ts   # Form state & validation
└── icons.tsx                 # ✅ Icon components
```

## Next Steps

### Phase 1: Extract Components (Priority Order)

1. **QuotationFilters.tsx** (Highest Priority)
   - Extract lines ~1600-1750 (filter UI)
   - Use `useQuotationFilters` hook
   - Props: filter state + setters

2. **QuotationTable.tsx**
   - Extract table rendering (~1750-1950)
   - Include row actions (view, edit, delete, status)
   - Props: quotations, onView, onEdit, onDelete, onStatusChange

3. **QuotationViewDialog.tsx**
   - Extract view dialog (~1700-1800)
   - Props: quotation, open, onClose

4. **QuotationForm.tsx**
   - Extract form UI (~1100-1580)
   - Include item management, period fields
   - Use new `useQuotationForm` hook
   - Props: quotation (for edit), onSave, onCancel

5. **QuotationPreview.tsx**
   - Extract preview sidebar (~1467-1577)
   - Props: formData, items, orgSettings, previewNumber

### Phase 2: Create useQuotationForm Hook

Extract form logic:
- Form state management
- Item CRUD operations
- Period parsing/formatting
- Validation logic
- Save function

### Phase 3: Refactor Main View

1. Replace imports with new components
2. Use hooks for data/filters
3. Implement unified dialog state
4. Add keyboard shortcuts (Ctrl+N for new)
5. Replace alerts with toast notifications

## Implementation Pattern

### Example: QuotationFilters Component

```tsx
interface QuotationFiltersProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  statusFilter: QuotationStatus | "all"
  setStatusFilter: (value: QuotationStatus | "all") => void
  createdByFilter: string
  setCreatedByFilter: (value: string) => void
  datePreset: DatePreset
  setDatePreset: (value: DatePreset) => void
  issuedFrom: string
  setIssuedFrom: (value: string) => void
  issuedTo: string
  setIssuedTo: (value: string) => void
  applyPreset: (preset: DatePreset) => void
  users: User[]
  statusOptions: QuotationStatus[]
}

export function QuotationFilters(props: QuotationFiltersProps) {
  // Component implementation
}
```

### Main View Structure

```tsx
export default function QuotationsView() {
  const { user } = useAuth()
  const { quotations, clients, users, orgSettings, loading, reloadQuotations } = useQuotations()
  const { filteredQuotations, ...filters } = useQuotationFilters(quotations)
  const [dialogState, setDialogState] = useState<{ mode: "view"|"edit"|"create"|null, data?: Quotation }>({ mode: null })

  // Memoized stats
  const stats = useMemo(() => {
    // Calculate stats from filteredQuotations
  }, [filteredQuotations])

  return (
    <div>
      <StatsGrid stats={stats} />
      <QuotationFilters {...filters} users={users} />
      <QuotationTable 
        quotations={filteredQuotations}
        onView={(q) => setDialogState({ mode: "view", data: q })}
        onEdit={(q) => setDialogState({ mode: "edit", data: q })}
      />
      
      {/* Dialogs */}
      {dialogState.mode === "view" && (
        <QuotationViewDialog 
          quotation={dialogState.data!} 
          onClose={() => setDialogState({ mode: null })} 
        />
      )}
      {dialogState.mode === "edit" && (
        <QuotationForm 
          mode="edit"
          quotation={dialogState.data!}
          onSave={async (data) => {
            await saveQuotation(data)
            setDialogState({ mode: null })
          }}
          onCancel={() => setDialogState({ mode: null })}
        />
      )}
    </div>
  )
}
```

## Key Improvements

1. **Performance**
   - Parallel data fetching (useQuotations)
   - Memoized filters (useMemo)
   - Reduced re-renders

2. **Maintainability**
   - Single responsibility per component
   - Clear prop interfaces
   - Easier testing

3. **UX**
   - Loading states for save/delete
   - Toast notifications instead of alerts
   - Keyboard shortcuts
   - Confirmation dialogs

## Migration Checklist

- [ ] Extract QuotationFilters component
- [ ] Extract QuotationTable component
- [ ] Extract QuotationViewDialog component
- [ ] Extract QuotationForm component
- [ ] Extract QuotationPreview component
- [ ] Create useQuotationForm hook
- [ ] Update main QuotationsView
- [ ] Replace alerts with toasts
- [ ] Add keyboard shortcuts
- [ ] Add loading spinners
- [ ] Test all functionality
- [ ] Remove old file

## Notes

- Keep existing functionality intact
- Maintain all current features
- Test incrementally
- Update imports as you go

