import { formatCurrency, numberToWords } from "./utils"
import type { InvoiceItem, OrganizationSettings } from "./types"

interface PrintHTMLOptions {
  invoiceNumber: string
  issueDate: string
  modeOfPayment?: string
  selectedClient?: {
    name: string
    address?: string
    phone?: string
  }
  items: InvoiceItem[]
  orgSettings: OrganizationSettings
  previewNumber?: string
}

export function generatePrintHTML({
  invoiceNumber,
  issueDate,
  modeOfPayment,
  selectedClient,
  items,
  orgSettings,
  previewNumber,
}: PrintHTMLOptions): string {
  const calculatedTotal = items.reduce((sum, item) => sum + item.amount, 0)
  const itemsRows = items.length
    ? items
        .map(
          (item) => `
            <tr>
              <td style="padding:8px;text-align:left;color:#111827;">
                <div style="font-weight:500;">${item.description}</div>
                ${
                  item.period
                    ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;word-break:break-word;white-space:pre-line;">${item.period}</div>`
                    : ""
                }
              </td>
              <td style="padding:8px;text-align:right;font-weight:500;color:#111827;">${formatCurrency(item.amount)}</td>
            </tr>
          `,
        )
        .join("")
    : `
      <tr>
        <td colspan="2" style="padding:16px;text-align:center;color:#6b7280;">No items</td>
      </tr>
    `

  const formattedDate = issueDate ? new Date(issueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : new Date().toLocaleDateString()
  const addressDisplay = orgSettings.address ? orgSettings.address.toUpperCase() : "22ND CHINNA KANNU CHETTY STREET KARAIKAL PUDUCHERRY 609602"
  const emailDisplay = orgSettings.email ? orgSettings.email : "Kathirassociates@gmail.com"
  const phoneDisplay = orgSettings.phone || "+91 8940001742 +91 9629400488"
  const invoiceNo = previewNumber || invoiceNumber

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Invoice ${invoiceNo}</title>
        <style>
          @media print {
            @page { margin: 0.5in; }
          }
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #111827; background: #ffffff; }
          h1, h2, h3 { margin: 0; }
          .header { text-align: center; margin-bottom: 24px; }
          .company-name { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 12px; }
          .quote-section { border-top: 2px solid #9ca3af; border-bottom: 2px solid #9ca3af; padding: 12px 0; margin-bottom: 12px; }
          .items-section { border-top: 2px solid #9ca3af; padding-top: 12px; margin-top: 12px; }
          table { width: 100%; border-collapse: collapse; }
          th { border-bottom: 2px solid #9ca3af; }
          tr { border-bottom: 1px solid #d1d5db; }
          .total-row { border-top: 2px solid #9ca3af; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name" style="justify-content: center;">
            <img src="/Logo.png" alt="Kathir Associates" style="height: 60px; width: 300px; object-fit: contain;" />
          </div>
          <div style="margin-top: 12px; font-size: 12px; font-weight: 500; text-transform: uppercase; color: #111827;">
            <p>${addressDisplay}</p>
            <p style="margin-top: 2x; text-transform: none;">Email : ${emailDisplay}</p>
            <p style="margin-top: 2px; text-transform: none;">Contact : ${phoneDisplay}</p>
            
          </div>
        </div>

        <div class="quote-section">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 18px; font-weight: bold; color: #111827;">Invoice</span>
            <span style="font-size: 12px; font-weight: 500; color: #374151;">Bill No : ${invoiceNo}</span>
          </div>
          <div style="border-top: 2px solid #9ca3af; padding-top: 8px; font-size: 12px; color: #374151;">

          <div style="padding-top: 8px; font-size: 12px; color: #374151;">
            <p>Date : ${formattedDate}</p>
            <div style="margin-top: 8px;">
              <p style="font-weight: 600; color: #111827;">Client detail :</p>
              <p style="margin-left: 8px;">Name : ${selectedClient ? selectedClient.name : ""}</p>
              <p style="margin-left: 8px;">Address : ${selectedClient?.address || "N/A"}</p>
              <p style="margin-left: 8px;">Phone number : ${selectedClient?.phone || "N/A"}</p>
              <p style="margin-left: 8px;">Mode of payment : ${modeOfPayment || "N/A"}</p>
            </div>
          </div>
        </div>

        <div class="items-section">
          <table>
            <thead>
              <tr>
                <th style="padding: 8px; text-align: left; font-weight: bold; color: #111827;">Item Name</th>
                <th style="padding: 8px; text-align: right; font-weight: bold; color: #111827;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
              <tr class="table-auto">
                <td style="padding: 12px; text-align: left; font-weight: bold; font-size: 18px; color: #111827;">TOTAL</td>
                <td style="padding: 12px; text-align: right; font-weight: bold; font-size: 18px; color: #111827;">${formatCurrency(calculatedTotal)}</td>
              </tr>
          </table>
        </div>

        <div style="margin-top: 16px; border-top: 2px solid #9ca3af; padding-top: 12px;">
          <p style="color: #374151; font-size: 12px;">In Words : ${calculatedTotal === 0 ? "Zero Only" : numberToWords(calculatedTotal)}</p>
        </div>

        <div style="margin-top: 24px; display: flex; justify-content: flex-end;">
          <div style="text-align: right;">
            <p style="color: #374151; font-size: 12px; margin-bottom: 8px;">Signature</p>
          </div>
        </div>

        <p style="margin-top: 32px; text-align: center; color: #6b7280; font-size: 12px; font-weight: 500;">Thank You For Visiting!</p>
      </body>
    </html>
  `
}

export function openPrintDialog(htmlContent: string): void {
  // Create a hidden iframe for printing (works in Tauri and browsers)
  const iframe = document.createElement("iframe")
  iframe.style.position = "fixed"
  iframe.style.right = "0"
  iframe.style.bottom = "0"
  iframe.style.width = "0"
  iframe.style.height = "0"
  iframe.style.border = "0"
  iframe.style.visibility = "hidden"
  
  document.body.appendChild(iframe)
  
  let hasPrinted = false
  
  const cleanup = () => {
    if (iframe.parentNode) {
      document.body.removeChild(iframe)
    }
  }
  
  const triggerPrint = () => {
    if (hasPrinted) return
    hasPrinted = true
    
    setTimeout(() => {
      try {
        const printWindow = iframe.contentWindow
        if (!printWindow) {
          cleanup()
          throw new Error("Unable to access iframe window")
        }
        
        printWindow.focus()
        printWindow.print()
        
        // Clean up after a delay (allows time for print dialog)
        setTimeout(cleanup, 2000)
      } catch (error) {
        console.error("Print error:", error)
        cleanup()
        throw error
      }
    }, 300)
  }
  
  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
    if (!iframeDoc) {
      cleanup()
      throw new Error("Unable to access iframe document")
    }
    
    // Write content to iframe
    iframeDoc.open()
    iframeDoc.write(htmlContent)
    iframeDoc.close()
    
    // Wait for content to load, then trigger print
    // Use onload event if available
    iframe.onload = () => {
      triggerPrint()
    }
    
    // Fallback: trigger after a short delay if onload doesn't fire
    setTimeout(() => {
      if (!hasPrinted && iframe.parentNode) {
        triggerPrint()
      }
    }, 1000)
  } catch (error) {
    cleanup()
    throw error
  }
}

