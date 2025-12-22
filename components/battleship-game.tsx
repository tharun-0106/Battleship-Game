"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ShipPlacement } from "@/components/ship-placement"
import { GameBoard } from "@/components/game-board"
import { GameStatus } from "@/components/game-status"
import { ShipIcon, Target, Trophy } from "lucide-react"
import {
  createBoard,
  randomPlaceShips,
  extractShips,
  remainingShipSizes,
  allShipsSunk,
  checkAndAnnounceSunk,
  createAIState,
  aiGetShot,
  aiAddTargets,
  aiClearLineMemoryIfShipSunk,
  placeShip,
  SHIP_SIZES,
  SHIP,
  HIT,
  MISS,
  type Board,
  type Ship,
  type AIState,
} from "@/lib/battleship-logic"

type GamePhase = "placement" | "ready" | "playing" | "finished"

export function BattleshipGame() {
  const [phase, setPhase] = useState<GamePhase>("placement")
  const [playerBoard, setPlayerBoard] = useState<Board>(createBoard())
  const [aiBoard, setAIBoard] = useState<Board>(createBoard())
  const [playerShips, setPlayerShips] = useState<Ship[]>([])
  const [aiShips, setAIShips] = useState<Ship[]>([])
  const [aiState, setAIState] = useState<AIState>(createAIState())
  const [currentTurn, setCurrentTurn] = useState<"player" | "ai">("player")
  const [message, setMessage] = useState("Place your ships on the grid")
  const [winner, setWinner] = useState<"player" | "ai" | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const [placedShipData, setPlacedShipData] = useState<
    { row: number; col: number; length: number; orientation: "H" | "V" }[]
  >([])

  const handleShipsPlaced = (placedShips: { row: number; col: number; length: number; orientation: "H" | "V" }[]) => {
    setPlacedShipData(placedShips)
    setMessage('Ships placed! Click "Confirm & Start" to begin the battle')
    setPhase("ready")
  }

  const startGame = () => {
    setIsProcessing(true)

    // Create player board from placed ships
    const newPlayerBoard = createBoard()
    for (const ship of placedShipData) {
      placeShip(newPlayerBoard, ship.row, ship.col, ship.length, ship.orientation)
    }
    const playerShipsExtracted = extractShips(newPlayerBoard)
    setPlayerBoard(newPlayerBoard)
    setPlayerShips(playerShipsExtracted)

    // Create AI board with random placement
    const newAIBoard = createBoard()
    const aiShipsPlaced = randomPlaceShips(newAIBoard, SHIP_SIZES)
    setAIBoard(newAIBoard)
    setAIShips(aiShipsPlaced)

    // Initialize AI state
    setAIState(createAIState())

    setPhase("playing")
    setMessage("Battle started! Click on enemy grid to attack")
    setIsProcessing(false)
  }

  const handlePlayerAttack = (row: number, col: number) => {
    if (phase !== "playing" || currentTurn !== "player" || isProcessing) return

    // Check if already attacked
    if (aiBoard[row][col] === HIT || aiBoard[row][col] === MISS) {
      setMessage("You already attacked this position!")
      return
    }

    setIsProcessing(true)

    const newAIBoard = aiBoard.map((r) => [...r])
    const isHit = newAIBoard[row][col] === SHIP

    if (isHit) {
      newAIBoard[row][col] = HIT
      const sunkMsg = checkAndAnnounceSunk(newAIBoard, aiShips, row, col)

      if (allShipsSunk(newAIBoard)) {
        setAIBoard(newAIBoard)
        setWinner("player")
        setPhase("finished")
        setMessage("Victory! You sank all enemy ships! 🏆")
        setIsProcessing(false)
        return
      }

      setMessage(sunkMsg ? `HIT! ${sunkMsg}` : "HIT! 🎯")
    } else {
      newAIBoard[row][col] = MISS
      setMessage("Miss! Enemy's turn...")
    }

    setAIBoard(newAIBoard)
    setCurrentTurn("ai")

    // AI turn after delay
    setTimeout(() => {
      performAITurn()
    }, 1500)
  }

  const performAITurn = () => {
    const aiRemainingShips = remainingShipSizes(playerBoard, playerShips)
    const [row, col] = aiGetShot(aiState, aiRemainingShips)

    const newPlayerBoard = playerBoard.map((r) => [...r])
    const newAIState = { ...aiState }

    newAIState.tried.add(`${row},${col}`)
    const isHit = newPlayerBoard[row][col] === SHIP

    if (isHit) {
      newPlayerBoard[row][col] = HIT
      newAIState.mode = "TARGET"
      aiAddTargets(newAIState, row, col, newPlayerBoard)

      const sunkMsg = checkAndAnnounceSunk(newPlayerBoard, playerShips, row, col)
      if (sunkMsg) {
        aiClearLineMemoryIfShipSunk(newAIState, newPlayerBoard)
      }

      if (allShipsSunk(newPlayerBoard)) {
        setPlayerBoard(newPlayerBoard)
        setAIState(newAIState)
        setWinner("ai")
        setPhase("finished")
        setMessage("Defeat! Enemy sank all your ships!")
        setIsProcessing(false)
        return
      }

      setMessage(sunkMsg ? `Enemy HIT you! ${sunkMsg}` : "Enemy HIT your ship! 💥")
    } else {
      newPlayerBoard[row][col] = MISS
      setMessage("Enemy missed! Your turn")
    }

    setPlayerBoard(newPlayerBoard)
    setAIState(newAIState)
    setCurrentTurn("player")
    setIsProcessing(false)
  }

  const resetGame = () => {
    setPhase("placement")
    setPlayerBoard(createBoard())
    setAIBoard(createBoard())
    setPlayerShips([])
    setAIShips([])
    setAIState(createAIState())
    setCurrentTurn("player")
    setMessage("Place your ships on the grid")
    setWinner(null)
    setIsProcessing(false)
    setPlacedShipData([])
  }

  const playerRemainingShips = remainingShipSizes(playerBoard, playerShips)
  const aiRemainingShips = remainingShipSizes(aiBoard, aiShips)

  return (
    <div className="container mx-auto max-w-7xl">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-3">
          <ShipIcon className="w-10 h-10 text-primary" />
          <h1 className="text-4xl md:text-5xl font-bold text-balance">Battleship</h1>
          <Target className="w-10 h-10 text-secondary" />
        </div>
        <p className="text-muted-foreground text-lg">Strategic naval combat game</p>
      </div>

      <GameStatus
        phase={phase}
        currentTurn={currentTurn}
        message={message}
        playerRemainingShips={playerRemainingShips}
        aiRemainingShips={aiRemainingShips}
      />

      {phase === "placement" && <ShipPlacement onComplete={handleShipsPlaced} />}

      {phase === "ready" && (
        <Card className="p-8 text-center max-w-md mx-auto">
          <h2 className="text-2xl font-bold mb-4">Ready for Battle?</h2>
          <p className="text-muted-foreground mb-6">
            Your ships are in position. The enemy is preparing their fleet. Start the battle when you're ready!
          </p>
          <Button onClick={startGame} size="lg" className="w-full" disabled={isProcessing}>
            <Target className="mr-2 h-5 w-5" />
            {isProcessing ? "Starting..." : "Confirm & Start Battle"}
          </Button>
        </Card>
      )}

      {(phase === "playing" || phase === "finished") && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Your Fleet</h2>
              <div className="text-sm text-muted-foreground">Defense Grid</div>
            </div>
            <GameBoard board={playerBoard} showShips={true} interactive={false} onCellClick={() => {}} />
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Enemy Waters</h2>
              <div className="text-sm text-muted-foreground">
                {currentTurn === "player" && phase === "playing" && !isProcessing ? "Select Target" : "Stand By"}
              </div>
            </div>
            <GameBoard
              board={aiBoard}
              showShips={false}
              interactive={phase === "playing" && currentTurn === "player" && !isProcessing}
              onCellClick={handlePlayerAttack}
            />
          </Card>
        </div>
      )}

      {phase === "finished" && (
        <Card className="mt-6 p-8 text-center max-w-md mx-auto bg-card">
          <Trophy className={`w-16 h-16 mx-auto mb-4 ${winner === "player" ? "text-accent" : "text-destructive"}`} />
          <h2 className="text-3xl font-bold mb-2">{winner === "player" ? "Victory!" : "Defeat"}</h2>
          <p className="text-muted-foreground mb-6">
            {winner === "player"
              ? "Congratulations! You sank all enemy ships!"
              : "The enemy has destroyed your entire fleet."}
          </p>
          <Button onClick={resetGame} size="lg" className="w-full">
            Play Again
          </Button>
        </Card>
      )}
    </div>
  )
}
