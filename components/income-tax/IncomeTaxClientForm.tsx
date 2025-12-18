"use client"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { Loader2, UserPlus, AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { IncomeTaxClient } from "@/lib/income-tax/types"

interface IncomeTaxClientFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (client: IncomeTaxClient) => void
  createClient: (data: {
    file_number: string
    name: string
    address: string
    pan: string
    father_name: string
    dob: string
    ph_no: string
  }) => Promise<IncomeTaxClient | null>
}

interface FormErrors {
  file_number?: string
  name?: string
  address?: string
  pan?: string
  father_name?: string
  dob?: string
  ph_no?: string
}

export function IncomeTaxClientForm({
  open,
  onOpenChange,
  onSuccess,
  createClient,
}: IncomeTaxClientFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    file_number: "",
    name: "",
    address: "",
    pan: "",
    father_name: "",
    dob: "",
    ph_no: "",
  })
  const [errors, setErrors] = useState<FormErrors>({})

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setFormData({
        file_number: "",
        name: "",
        address: "",
        pan: "",
        father_name: "",
        dob: "",
        ph_no: "",
      })
      setErrors({})
    }
  }, [open])

  const validateField = (field: keyof typeof formData, value: string): string | undefined => {
    switch (field) {
      case "file_number":
        if (!value.trim()) return "File number is required"
        break
      case "name":
        if (!value.trim()) return "Name is required"
        if (value.trim().length < 2) return "Name must be at least 2 characters"
        break
      case "address":
        if (!value.trim()) return "Address is required"
        if (value.trim().length < 5) return "Address must be at least 5 characters"
        break
      case "pan":
        if (!value.trim()) return "PAN is required"
        if (value.trim().length !== 10) return "PAN must be exactly 10 characters"
        break
      case "father_name":
        if (!value.trim()) return "Father's name is required"
        if (value.length > 25) return "Father's name must be 25 characters or less"
        break
      case "dob":
        if (!value) return "Date of birth is required"
        {
          const dob = new Date(value)
          const today = new Date()
          if (dob > today) return "Date of birth cannot be in the future"
          const age = today.getFullYear() - dob.getFullYear()
          if (age > 120) return "Please enter a valid date of birth"
        }
        break
      case "ph_no":
        if (!value.trim()) return "Phone number is required"
        if (value.trim().length < 10) return "Phone number must be at least 10 digits"
        break
    }
    return undefined
  }

  const handleFieldChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }

    // Real-time validation for specific fields
    if (field === "pan") {
      const upperValue = value.toUpperCase().replace(/[^A-Z0-9]/g, "")
      setFormData((prev) => ({ ...prev, pan: upperValue }))
      if (upperValue.length > 10) return
    }

    if (field === "father_name" && value.length > 25) return
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}
    let isValid = true

    Object.keys(formData).forEach((key) => {
      const field = key as keyof typeof formData
      const error = validateField(field, formData[field])
      if (error) {
        newErrors[field] = error
        isValid = false
      }
    })

    setErrors(newErrors)
    return isValid
  }

  const resetForm = () => {
    setFormData({
      file_number: "",
      name: "",
      address: "",
      pan: "",
      father_name: "",
      dob: "",
      ph_no: "",
    })
    setErrors({})
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix all errors before submitting",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const client = await createClient({
        file_number: formData.file_number.trim(),
        name: formData.name.trim(),
        address: formData.address.trim(),
        pan: formData.pan.trim().toUpperCase(),
        father_name: formData.father_name.trim(),
        dob: formData.dob,
        ph_no: formData.ph_no.trim(),
      })

      if (client) {
        toast({
          title: "Success",
          description: "Income tax client added successfully",
        })
        resetForm()
        onSuccess(client)
        onOpenChange(false)
      }
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create income tax client"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
      
      // Set specific error if it's a duplicate file number
      if (errorMessage.toLowerCase().includes("file number") || errorMessage.toLowerCase().includes("unique")) {
        setErrors((prev) => ({ ...prev, file_number: "File number already exists" }))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card/95 backdrop-blur-md border-border/60 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Add Income Tax Client
          </DialogTitle>
          <DialogDescription>
            Enter the client's information below. All fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        {Object.keys(errors).length > 0 && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="sr-only">Validation Errors</AlertTitle>
            <AlertDescription>
              Please fix the errors below before submitting the form.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="file_number" className="text-sm font-semibold">
                File Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="file_number"
                value={formData.file_number}
                onChange={(e) => handleFieldChange("file_number", e.target.value)}
                placeholder="Enter unique file number"
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.file_number ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.file_number && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.file_number}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-semibold">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Enter client full name"
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.name ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.name && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="address" className="text-sm font-semibold">
                Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                placeholder="Enter complete address"
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.address ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.address && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.address}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pan" className="text-sm font-semibold">
                PAN <span className="text-destructive">*</span>
              </Label>
              <Input
                id="pan"
                value={formData.pan}
                onChange={(e) => handleFieldChange("pan", e.target.value)}
                placeholder="ABCDE1234F"
                maxLength={10}
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all uppercase ${
                  errors.pan ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.pan && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.pan}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="father_name" className="text-sm font-semibold">
                Father Name <span className="text-destructive">*</span>
                <span className="text-xs text-muted-foreground font-normal ml-1">(max 25 chars)</span>
              </Label>
              <Input
                id="father_name"
                value={formData.father_name}
                onChange={(e) => handleFieldChange("father_name", e.target.value)}
                placeholder="Enter father's name"
                maxLength={25}
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.father_name ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              <div className="flex items-center justify-between">
                {errors.father_name && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.father_name}
                  </p>
                )}
                <p className="text-xs text-muted-foreground ml-auto">
                  {formData.father_name.length}/25
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dob" className="text-sm font-semibold">
                Date of Birth <span className="text-destructive">*</span>
              </Label>
              <Input
                id="dob"
                type="date"
                value={formData.dob}
                onChange={(e) => handleFieldChange("dob", e.target.value)}
                max={new Date().toISOString().split("T")[0]}
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.dob ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.dob && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.dob}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ph_no" className="text-sm font-semibold">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ph_no"
                type="tel"
                value={formData.ph_no}
                onChange={(e) => handleFieldChange("ph_no", e.target.value)}
                placeholder="Enter phone number"
                className={`bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all ${
                  errors.ph_no ? "border-destructive" : ""
                }`}
                disabled={submitting}
              />
              {errors.ph_no && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.ph_no}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm()
                onOpenChange(false)
              }}
              disabled={submitting}
              className="bg-background/80 backdrop-blur-sm border-border/60 hover:bg-muted/50"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={submitting}
              className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Client
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
