"use client"

import { useEffect, useState } from "react"
import { Progress } from "@/components/ui/progress"
import { Clock } from "lucide-react"

interface RateLimitInfo {
  limit: number
  remaining: number
  resetTime: number
}

interface RateLimitIndicatorProps {
  rateLimit: RateLimitInfo
}

export function RateLimitIndicator({ rateLimit }: RateLimitIndicatorProps) {
  const [timeLeft, setTimeLeft] = useState(0)

  useEffect(() => {
    const updateTimeLeft = () => {
      const now = Date.now()
      const left = Math.max(0, Math.ceil((rateLimit.resetTime - now) / 1000))
      setTimeLeft(left)
    }

    updateTimeLeft()
    const interval = setInterval(updateTimeLeft, 1000)

    return () => clearInterval(interval)
  }, [rateLimit.resetTime])

  const percentage = (rateLimit.remaining / rateLimit.limit) * 100
  const isLow = rateLimit.remaining <= 3

  return (
    <div className="bg-card border-2 rounded-lg p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            Requests: {rateLimit.remaining}/{rateLimit.limit}
          </span>
        </div>
        {timeLeft > 0 && <span className="text-sm text-muted-foreground">Resets in {timeLeft}s</span>}
      </div>
      <Progress value={percentage} className={`h-2 ${isLow ? "[&>div]:bg-warning" : "[&>div]:bg-primary"}`} />
    </div>
  )
}
