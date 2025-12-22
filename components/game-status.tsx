"use client"

import { Card } from "@/components/ui/card"
import { Anchor, Target } from "lucide-react"

interface GameStatusProps {
  phase: string
  currentTurn: "player" | "ai"
  message: string
  playerRemainingShips: number[]
  aiRemainingShips: number[]
}

export function GameStatus({ phase, currentTurn, message, playerRemainingShips, aiRemainingShips }: GameStatusProps) {
  if (phase === "placement") return null

  return (
    <Card className="p-6 mb-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Anchor className="w-6 h-6 text-primary" />
          <div>
            <div className="text-sm text-muted-foreground">Your Fleet</div>
            <div className="font-semibold">
              {playerRemainingShips.length} ship{playerRemainingShips.length !== 1 ? "s" : ""} remaining
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className={`text-lg font-bold ${currentTurn === "player" ? "text-accent" : "text-muted-foreground"}`}>
            {message}
          </div>
          {phase === "playing" && (
            <div className="text-sm text-muted-foreground mt-1">
              {currentTurn === "player" ? "Your Turn" : "Enemy Turn"}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Enemy Fleet</div>
            <div className="font-semibold">
              {aiRemainingShips.length} ship{aiRemainingShips.length !== 1 ? "s" : ""} remaining
            </div>
          </div>
          <Target className="w-6 h-6 text-secondary" />
        </div>
      </div>
    </Card>
  )
}
