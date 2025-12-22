"use client"

import { BattleshipGame } from "@/components/battleship-game"

export default function Page() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <BattleshipGame />
    </main>
  )
}
