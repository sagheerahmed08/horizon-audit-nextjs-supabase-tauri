"use client"

import { useState, useCallback, useEffect } from "react"

export interface Task {
  id: string
  title: string
  description: string
  status: "pending" | "in-progress" | "completed"
  priority: "low" | "medium" | "high"
  dueDate: string
  assignee: string
}

export interface Meeting {
  id: string
  title: string
  description: string
  date: string
  time: string
  location: string
  attendees: string[]
  status: "scheduled" | "completed" | "cancelled"
}

export interface Quotation {
  id: string
  number: string
  client: string
  service: string
  amount: number
  status: "draft" | "sent" | "accepted" | "rejected"
  createdDate: string
  expiryDate: string
}

export interface Invoice {
  id: string
  number: string
  client: string
  amount: number
  status: "draft" | "sent" | "paid"
  issueDate: string
}

export interface SOP {
  id: string
  title: string
  category: string
  version: string
  lastUpdated: string
  status: "active" | "draft" | "archived"
}

export interface Client {
  id: string
  name: string
  email: string
  phone: string
  address: string
  businessType: string
  status: "active" | "inactive"
  joinDate: string
}

const STORAGE_KEY = "audit_system_data"

export const useAuditStore = () => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [sops, setSOPs] = useState<SOP[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const data = JSON.parse(stored)
        setTasks(data.tasks || [])
        setMeetings(data.meetings || [])
        setQuotations(data.quotations || [])
        setInvoices(data.invoices || [])
        setSOPs(data.sops || [])
        setClients(data.clients || [])
      } catch (e) {
        console.error("Failed to load stored data", e)
      }
    }
    setIsLoaded(true)
  }, [])

  // Save to localStorage whenever data changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tasks,
          meetings,
          quotations,
          invoices,
          sops,
          clients,
        }),
      )
    }
  }, [tasks, meetings, quotations, invoices, sops, clients, isLoaded])

  // Task operations
  const addTask = useCallback((task: Omit<Task, "id">) => {
    setTasks((prev) => [...prev, { ...task, id: Date.now().toString() }])
  }, [])

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)))
  }, [])

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Meeting operations
  const addMeeting = useCallback((meeting: Omit<Meeting, "id">) => {
    setMeetings((prev) => [...prev, { ...meeting, id: Date.now().toString() }])
  }, [])

  const updateMeeting = useCallback((id: string, updates: Partial<Meeting>) => {
    setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)))
  }, [])

  const deleteMeeting = useCallback((id: string) => {
    setMeetings((prev) => prev.filter((m) => m.id !== id))
  }, [])

  // Similar operations for other modules...
  const addQuotation = useCallback((quotation: Omit<Quotation, "id">) => {
    setQuotations((prev) => [...prev, { ...quotation, id: Date.now().toString() }])
  }, [])

  const updateQuotation = useCallback((id: string, updates: Partial<Quotation>) => {
    setQuotations((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)))
  }, [])

  const deleteQuotation = useCallback((id: string) => {
    setQuotations((prev) => prev.filter((q) => q.id !== id))
  }, [])

  const addInvoice = useCallback((invoice: Omit<Invoice, "id">) => {
    setInvoices((prev) => [...prev, { ...invoice, id: Date.now().toString() }])
  }, [])

  const updateInvoice = useCallback((id: string, updates: Partial<Invoice>) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)))
  }, [])

  const deleteInvoice = useCallback((id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id))
  }, [])

  const addSOP = useCallback((sop: Omit<SOP, "id">) => {
    setSOPs((prev) => [...prev, { ...sop, id: Date.now().toString() }])
  }, [])

  const updateSOP = useCallback((id: string, updates: Partial<SOP>) => {
    setSOPs((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)))
  }, [])

  const deleteSOP = useCallback((id: string) => {
    setSOPs((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const addClient = useCallback((client: Omit<Client, "id">) => {
    setClients((prev) => [...prev, { ...client, id: Date.now().toString() }])
  }, [])

  const updateClient = useCallback((id: string, updates: Partial<Client>) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)))
  }, [])

  const deleteClient = useCallback((id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id))
  }, [])

  return {
    tasks,
    meetings,
    quotations,
    invoices,
    sops,
    clients,
    isLoaded,
    addTask,
    updateTask,
    deleteTask,
    addMeeting,
    updateMeeting,
    deleteMeeting,
    addQuotation,
    updateQuotation,
    deleteQuotation,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    addSOP,
    updateSOP,
    deleteSOP,
    addClient,
    updateClient,
    deleteClient,
  }
}
