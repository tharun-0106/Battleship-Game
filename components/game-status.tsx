"use client"

import { Card } from "@/components/ui/card"
import { type Board, type Ship, remainingShipSizes } from "@/lib/battleship-logic"
import { Anchor, Target } from "lucide-react"

interface GameStatusProps {
  phase: string
  currentTurn: "player" | "ai"
  message: string
  playerShips: Ship[]
  aiShips: Ship[]
  playerBoard: Board
  aiBoard: Board
}

export function GameStatus({
  phase,
  currentTurn,
  message,
  playerShips,
  aiShips,
  playerBoard,
  aiBoard,
}: GameStatusProps) {
  if (phase === "placement") return null

  const playerRemaining = remainingShipSizes(playerBoard, playerShips)
  const aiRemaining = remainingShipSizes(aiBoard, aiShips)

  return (
    <Card className="p-6 mb-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Anchor className="w-6 h-6 text-primary" />
          <div>
            <div className="text-sm text-muted-foreground">Your Fleet</div>
            <div className="font-semibold">
              {playerRemaining.length} ship{playerRemaining.length !== 1 ? "s" : ""} remaining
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
              {aiRemaining.length} ship{aiRemaining.length !== 1 ? "s" : ""} remaining
            </div>
          </div>
          <Target className="w-6 h-6 text-secondary" />
        </div>
      </div>
    </Card>
  )
}
