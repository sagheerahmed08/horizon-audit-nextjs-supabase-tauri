# Invoices Module Refactoring Guide

## Overview
This guide outlines the refactoring of `components/Invoices-view.tsx` (2079 lines) into a modular, maintainable structure.

## Completed ✅

1. **Icons Extracted** (`components/Invoices/icons.tsx`)
   - All icon components moved to a dedicated file

2. **Print Utilities** (`lib/Invoices/print-utils.ts`)
   - `generatePrintHTML()` extracted
   - `openPrintDialog()` helper created

3. **Custom Hooks Created**
   - `useInvoices.ts` - Parallel data fetching, real-time sync
   - `useInvoiceFilters.ts` - Filtering logic with memoization

## Structure

```
components/Invoices/
├── InvoicesView.tsx        # Main orchestrator (200-300 lines)
├── InvoiceFilters.tsx      # Filter UI component
├── InvoiceTable.tsx        # Table display component
├── InvoiceForm.tsx         # Form for create/edit
├── InvoicePreview.tsx      # Preview sidebar component
├── InvoiceViewDialog.tsx   # View-only dialog
├── hooks/
│   ├── useInvoices.ts      # ✅ Data fetching
│   ├── useInvoiceFilters.ts # ✅ Filtering logic
│   └── useInvoiceForm.ts   # Form state & validation
└── icons.tsx                 # ✅ Icon components
```

## Next Steps

### Phase 1: Extract Components (Priority Order)

1. **InvoiceFilters.tsx** (Highest Priority)
   - Extract lines ~1600-1750 (filter UI)
   - Use `useInvoiceFilters` hook
   - Props: filter state + setters

2. **InvoiceTable.tsx**
   - Extract table rendering (~1750-1950)
   - Include row actions (view, edit, delete, status)
   - Props: Invoices, onView, onEdit, onDelete, onStatusChange

3. **InvoiceViewDialog.tsx**
   - Extract view dialog (~1700-1800)
   - Props: Invoice, open, onClose

4. **InvoiceForm.tsx**
   - Extract form UI (~1100-1580)
   - Include item management, period fields
   - Use new `useInvoiceForm` hook
   - Props: Invoice (for edit), onSave, onCancel

5. **InvoicePreview.tsx**
   - Extract preview sidebar (~1467-1577)
   - Props: formData, items, orgSettings, previewNumber

### Phase 2: Create useInvoiceForm Hook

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

### Example: InvoiceFilters Component

```tsx
interface InvoiceFiltersProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  statusFilter: InvoiceStatus | "all"
  setStatusFilter: (value: InvoiceStatus | "all") => void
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
  statusOptions: InvoiceStatus[]
}

export function InvoiceFilters(props: InvoiceFiltersProps) {
  // Component implementation
}
```

### Main View Structure

```tsx
export default function InvoicesView() {
  const { user } = useAuth()
  const { Invoices, clients, users, orgSettings, loading, reloadInvoices } = useInvoices()
  const { filteredInvoices, ...filters } = useInvoiceFilters(Invoices)
  const [dialogState, setDialogState] = useState<{ mode: "view"|"edit"|"create"|null, data?: Invoice }>({ mode: null })

  // Memoized stats
  const stats = useMemo(() => {
    // Calculate stats from filteredInvoices
  }, [filteredInvoices])

  return (
    <div>
      <StatsGrid stats={stats} />
      <InvoiceFilters {...filters} users={users} />
      <InvoiceTable 
        Invoices={filteredInvoices}
        onView={(q) => setDialogState({ mode: "view", data: q })}
        onEdit={(q) => setDialogState({ mode: "edit", data: q })}
      />
      
      {/* Dialogs */}
      {dialogState.mode === "view" && (
        <InvoiceViewDialog 
          Invoice={dialogState.data!} 
          onClose={() => setDialogState({ mode: null })} 
        />
      )}
      {dialogState.mode === "edit" && (
        <InvoiceForm 
          mode="edit"
          Invoice={dialogState.data!}
          onSave={async (data) => {
            await saveInvoice(data)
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
   - Parallel data fetching (useInvoices)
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

- [ ] Extract InvoiceFilters component
- [ ] Extract InvoiceTable component
- [ ] Extract InvoiceViewDialog component
- [ ] Extract InvoiceForm component
- [ ] Extract InvoicePreview component
- [ ] Create useInvoiceForm hook
- [ ] Update main InvoicesView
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

