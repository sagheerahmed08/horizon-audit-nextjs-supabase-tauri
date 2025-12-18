"use client"

import { useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useInvoiceForm } from "./hooks/useInvoiceForm"
import { InvoicePreview } from "./InvoicePreview"
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "./icons"
import { Share2, Printer } from "lucide-react"
import type { InvoiceRecord, OrganizationSettings } from "@/lib/invoices/types"
import { generateInvoiceNumber } from "@/lib/invoices/utils"

interface Client {
  id: number
  name: string
  email: string
  address: string
  phone: string
}

interface InvoiceFormProps {
  invoice?: InvoiceRecord | null
  invoices: InvoiceRecord[]
  clients: Client[]
  orgSettings: OrganizationSettings
  invoiceItemsSuggestions: string[]
  onCancel: () => void
  onSave: () => void
  user?: { username?: string } | null
}

export function InvoiceForm({
  invoice,
  invoices,
  clients,
  orgSettings,
  invoiceItemsSuggestions,
  onCancel,
  onSave,
  user,
}: InvoiceFormProps) {
  const {
    formData,
    setFormData,
    items,
    addItem,
    removeItem,
    updateItem,
    updatePeriodFormat,
    updatePeriodData,
    setPeriodEnabled,
    calculateTotal,
    saving,
    isSaved,
    saveInvoice,
    clientSearchQuery,
    setClientSearchQuery,
    filteredClients,
    selectedClient,
    draftNumber,
  } = useInvoiceForm({
    invoice,
    invoices,
    clients,
    user,
    onSave,
    onCancel,
  })

  const previewNumber = invoice ? invoice.number : draftNumber || generateInvoiceNumber(invoices)
  const total = calculateTotal()
  const paymentFilled = formData.modeOfPayment.trim().length > 0
  const isFormComplete =
    formData.client_id !== "none" &&
    !!selectedClient &&
    items.length > 0 &&
    paymentFilled &&
    items.every((item) => {
      const hasDescription = item.description.trim().length > 0
      const hasAmount = item.amount > 0
      const customValid =
        item.periodFormat !== "custom" || (item.periodData?.customText && item.periodData.customText.trim().length > 0)
      return hasDescription && hasAmount && customValid
    })
  const canShareOrPrint = isSaved && isFormComplete

  const handleCopyPreview = useCallback(() => {
    if (!canShareOrPrint) return
    const previewElement = document.getElementById("invoice-preview-pane")
    if (previewElement) {
      previewElement.scrollIntoView({ behavior: "smooth", block: "center" })
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("invoice-preview:copy"))
    }
  }, [canShareOrPrint])

  const handleDownloadPreview = useCallback(() => {
    if (!canShareOrPrint || typeof window === "undefined") return
    window.dispatchEvent(new CustomEvent("invoice-preview:download"))
  }, [canShareOrPrint])

  const handlePrintPreview = useCallback(() => {
    if (!canShareOrPrint || typeof window === "undefined") return
    window.dispatchEvent(new CustomEvent("invoice-preview:print"))
  }, [canShareOrPrint])

  return (
    <div className="w-full bg-background text-foreground lg:h-screen lg:overflow-hidden">
      <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col px-6 pt-4 pb-6 sm:px-10 lg:h-full lg:box-border">
        <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={onCancel} className="h-10 rounded-full px-4 text-muted-foreground hover:bg-muted/60">
              <ArrowLeftIcon />
              <span className="ml-2">Back</span>
            </Button>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-end">
            {invoice && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-muted px-3 py-1 text-sm font-medium text-foreground">
                #{invoice.number}
              </span>
            )}
            <Button
              onClick={saveInvoice}
              disabled={saving || formData.client_id === "none" || items.length === 0}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {saving ? "Saving..." : invoice ? "Update" : "Save"}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={!canShareOrPrint}>
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={!canShareOrPrint} onClick={handleCopyPreview}>
                  Copy PNG
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!canShareOrPrint} onClick={handleDownloadPreview}>
                  Download PNG
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" disabled={!canShareOrPrint} onClick={handlePrintPreview}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </header>

        <div className="flex-1 lg:overflow-hidden">
          <div className="grid h-full gap-6 lg:grid-cols-[2fr_auto] lg:items-start">
            <div className="flex flex-col gap-5 lg:h-full lg:overflow-y-auto lg:pr-6">
              <Card className="mt-6 rounded-xl border border-border bg-card p-6 shadow-sm">
                <header className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">Invoice Details : {previewNumber}</h2>
                </header>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="issueDate-full" className="text-sm font-medium text-foreground">
                      Issued On
                    </Label>
                    <Input
                      id="issueDate-full"
                      type="date"
                      value={formData.issueDate}
                      onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                      className="h-11 border-border focus-visible:ring-primary/40"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Mode of Payment</Label>
                    <Select value={formData.modeOfPayment} onValueChange={(value) => setFormData({ ...formData, modeOfPayment: value })}>
                      <SelectTrigger className="h-11 border-border focus-visible:ring-primary/40">
                        <SelectValue placeholder="Select payment mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {["Cash", "UPI", "Card", "Bank Transfer"].map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              
                <header>
                  <h2 className="text-lg font-semibold text-foreground">Client Information</h2>
            
                </header>
                <div className="space-y-3">
                  <Input
                    placeholder="Search client by name..."
                    value={clientSearchQuery}
                    onChange={(e) => {
                      setClientSearchQuery(e.target.value)
                      if (!e.target.value) {
                        setFormData({ ...formData, client_id: "none" })
                      }
                    }}
                    className="h-11 border-border focus-visible:ring-primary/40"
                  />
                  {clientSearchQuery && filteredClients.length > 0 && (
                    <div className="max-h-[220px] overflow-y-auto rounded-lg border border-border bg-card shadow-md">
                      {filteredClients.map((client) => (
                        <button
                          key={client.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, client_id: String(client.id) })
                            setClientSearchQuery(client.name)
                          }}
                          className={`flex w-full flex-col items-start gap-1 border-b border-border/60 px-4 py-3 text-left text-sm transition hover:bg-primary/10 last:border-b-0 ${
                            formData.client_id === String(client.id) ? "bg-primary/10 border-l-4 border-primary" : ""
                          }`}
                        >
                          <span className="font-semibold text-foreground">{client.name}</span>
                          {client.email && <span className="text-xs text-muted-foreground">{client.email}</span>}
                          {client.address && <span className="text-xs text-muted-foreground">{client.address}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                  {clientSearchQuery && filteredClients.length === 0 && (
                    <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">No clients found — try a different name.</div>
                  )}
                  {formData.client_id !== "none" && selectedClient && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary font-semibold">
                          {selectedClient.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{selectedClient.name}</div>
                          {selectedClient.email && <div className="text-xs text-muted-foreground">{selectedClient.email}</div>}
                          {selectedClient.address && <div className="text-xs text-muted-foreground">{selectedClient.address}</div>}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFormData({ ...formData, client_id: "none" })
                          setClientSearchQuery("")
                        }}
                        className="text-xs text-muted-foreground hover:text-destructive"
                      >
                        Change
                      </Button>
                    </div>
                  )}
                </div>
              
                <header className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Invoice Items</h2>
                    <p className="text-sm text-muted-foreground">Enter services or products included in this Invoice.</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={addItem}
                    className="h-10 border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span className="ml-2">Add Item</span>
                  </Button>
                </header>

                <div className="space-y-4">
                  {items.map((item, index) => (
                    <Card key={item.id} className="rounded-xl border border-border/70 bg-card p-4 shadow-sm transition hover:shadow-md">
                      <div className="flex flex-col gap-4 md:flex-row">
                        <div className="flex-1 space-y-2">
                          <Label className="text-sm font-medium text-foreground">Item {index + 1}</Label>
                          <div className="relative">
                            <Input
                              value={item.description}
                              onChange={(e) => updateItem(item.id, "description", e.target.value)}
                              placeholder="Type or select from suggestions"
                              className="h-10 border-border focus-visible:ring-primary/40"
                              list={`item-suggestions-${item.id}`}
                            />
                            <datalist id={`item-suggestions-${item.id}`}>
                              {invoiceItemsSuggestions.map((suggestion) => (
                                <option key={suggestion} value={suggestion} />
                              ))}
                            </datalist>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`period-enabled-${item.id}`}
                                checked={item.periodEnabled ?? false}
                                onCheckedChange={(checked) => setPeriodEnabled(item.id, Boolean(checked))}
                              />
                              <Label htmlFor={`period-enabled-${item.id}`} className="text-xs font-medium text-muted-foreground cursor-pointer">
                                Enable period
                              </Label>
                            </div>
                            {item.periodEnabled ? (
                              <>
                                <RadioGroup
                                  value={item.periodFormat || ""}
                                  onValueChange={(value) =>
                                    updatePeriodFormat(
                                      item.id,
                                      value === "month-year" ? "month-year" : value === "fy" ? "fy" : value === "custom" ? "custom" : null,
                                    )
                                  }
                                  className="flex flex-row flex-wrap gap-4"
                                >
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="month-year" id={`month-year-${item.id}`} />
                                    <Label htmlFor={`month-year-${item.id}`} className="text-xs font-normal cursor-pointer">
                                      Month-Year
                                    </Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="fy" id={`fy-${item.id}`} />
                                    <Label htmlFor={`fy-${item.id}`} className="text-xs font-normal cursor-pointer">
                                      FY Format
                                    </Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="custom" id={`custom-${item.id}`} />
                                    <Label htmlFor={`custom-${item.id}`} className="text-xs font-normal cursor-pointer">
                                      Custom
                                    </Label>
                                  </div>
                                </RadioGroup>

                                {/* Month-Year Format Inputs */}
                                {item.periodFormat === "month-year" && (() => {
                              const currentYear = new Date().getFullYear()
                              const months = [
                                "January",
                                "February",
                                "March",
                                "April",
                                "May",
                                "June",
                                "July",
                                "August",
                                "September",
                                "October",
                                "November",
                                "December",
                              ]
                              const startYear = item.periodData?.startYear || String(currentYear)
                              const endYear = item.periodData?.endYear || String(currentYear)

                              return (
                                <div className="grid grid-cols-2 gap-2 pt-2">
                                  <div className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">Start Month</Label>
                                    <Select
                                      value={item.periodData?.startMonth || ""}
                                      onValueChange={(value) => updatePeriodData(item.id, "startMonth", value)}
                                    >
                                      <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder="Select month" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {months.map((month) => (
                                          <SelectItem key={month} value={month}>
                                            {month}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">Start Year</Label>
                                    <Input
                                      type="number"
                                      value={startYear}
                                      onChange={(e) => updatePeriodData(item.id, "startYear", e.target.value)}
                                      placeholder={String(currentYear)}
                                      min="2000"
                                      max="2099"
                                      className="h-9 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">End Month</Label>
                                    <Select
                                      value={item.periodData?.endMonth || ""}
                                      onValueChange={(value) => updatePeriodData(item.id, "endMonth", value)}
                                    >
                                      <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder="Select month" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {months.map((month) => (
                                          <SelectItem key={month} value={month}>
                                            {month}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">End Year</Label>
                                    <Input
                                      type="number"
                                      value={endYear}
                                      onChange={(e) => updatePeriodData(item.id, "endYear", e.target.value)}
                                      placeholder={String(currentYear)}
                                      min="2000"
                                      max="2099"
                                      className="h-9 text-sm"
                                    />
                                  </div>
                                </div>
                              )
                            })()}

                            {/* FY Format Input */}
                                {item.periodFormat === "fy" && (
                              <div className="grid grid-cols-2 gap-2 pt-2">
                                <div className="space-y-1">
                                  <Label className="text-xs text-muted-foreground">Start Year</Label>
                                  <Input
                                    type="number"
                                    value={item.periodData?.startYear || "2025"}
                                    onChange={(e) => updatePeriodData(item.id, "startYear", e.target.value)}
                                    placeholder="2025"
                                    min="2000"
                                    max="2099"
                                    className="h-9 text-sm"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs text-muted-foreground">End Year</Label>
                                  <Input
                                    type="number"
                                    value={item.periodData?.endYear || "2026"}
                                    onChange={(e) => updatePeriodData(item.id, "endYear", e.target.value)}
                                    placeholder="2026"
                                    min="2000"
                                    max="2099"
                                    className="h-9 text-sm"
                                  />
                                </div>
                              </div>
                            )}
                                {item.periodFormat === "custom" && (
                              <div className="pt-2 space-y-1">
                                <Label className="text-xs text-muted-foreground">Custom Period</Label>
                                <Input
                                  value={item.periodData?.customText || ""}
                                  onChange={(e) => updatePeriodData(item.id, "customText", e.target.value)}
                                  placeholder="Enter custom period (max 30 characters)"
                                  maxLength={30}
                                  className="h-9 text-sm"
                                />
                                <p className="text-[11px] text-muted-foreground text-right">
                                  {(item.periodData?.customText?.length || 0)}/30
                                </p>
                              </div>
                            )}
                              </>
                            ) : (
                              <p className="text-xs text-muted-foreground italic">Enable period to add Month-Year, FY, or custom text.</p>
                            )}
                            </div>
                        </div>
                        <div className="flex-1 md:max-w-xs">
                          <div className="space-y-2">
                            <Label className="text-xs font-medium text-muted-foreground">Amount</Label>
                            <Input
                              type="number"
                              value={item.amount}
                              onChange={(e) => updateItem(item.id, "amount", Number.parseFloat(e.target.value) || 0)}
                              className="h-10 border-border focus-visible:ring-primary/40"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                          className="self-start text-muted-foreground hover:text-destructive"
                          aria-label="Remove item"
                        >
                          <TrashIcon />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </Card>

              <Card className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">Additional Notes</h2>
                <Textarea
                  id="notes-full"
                  value={formData.notes}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, notes: e.target.value.slice(0, 50) })}
                  className="mt-4 min-h-[50px] border-border focus-visible:ring-primary/40"
                  placeholder="Reference note (max 50 characters)"
                  maxLength={50}
                />
              </Card>
            </div>

            <div className="hidden lg:flex lg:h-full lg:items-start lg:gap-6">
              <div className="h-full w-px bg-border" aria-hidden />
              <InvoicePreview
                formData={formData}
                items={items}
                selectedClient={selectedClient || undefined}
                orgSettings={orgSettings}
                previewNumber={previewNumber}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

