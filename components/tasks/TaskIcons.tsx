import { CheckCircle, Circle, ClipboardList, PenSquare, Plus, Trash2, UsersRound } from "lucide-react"

const GaugeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
    <path d="M12 13l3-3" />
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
)

const ClockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

const LightningIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
    <path d="M13 2L3 14h9l-1 8 10-12h-9z" />
  </svg>
)

const TrophyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
    <path d="M8 4v2a4 4 0 0 0 8 0V4" />
    <path d="M7 21h10" />
    <path d="M12 17v4" />
    <path d="M5 4h14" />
    <path d="M5 4v2a4 4 0 0 0 4 4" />
    <path d="M19 4v2a4 4 0 0 1-4 4" />
  </svg>
)

const FlameIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
    <path d="M12 2C7.5 6 7 9 7 12a5 5 0 0 0 10 0c0-3-1-4.5-5-10z" />
    <path d="M12 17a2 2 0 0 1-2-2c0-1.5.5-2.5 2-4 1.5 1.5 2 2.5 2 4a2 2 0 0 1-2 2z" />
  </svg>
)

export const TaskIcon = {
  Plus,
  Trash: Trash2,
  Trash2,
  CheckCircle,
  Circle,
  ClipboardList,
  PenSquare,
  UsersRound,
  Gauge: GaugeIcon,
  Clock: ClockIcon,
  Lightning: LightningIcon,
  Trophy: TrophyIcon,
  Flame: FlameIcon,
}

