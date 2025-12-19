"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ShipPlacement } from "@/components/ship-placement"
import { GameBoard } from "@/components/game-board"
import { GameStatus } from "@/components/game-status"
import {
  createBoard,
  randomPlaceShips,
  allShipsSunk,
  checkAndAnnounceSunk,
  remainingShipSizes,
  type Board,
  type Ship,
  SHIP_SIZES,
  HIT,
  MISS,
  SHIP,
  EMPTY,
  type AIState,
  createAIState,
  aiGetShot,
  aiAddTargets,
  aiClearLineMemoryIfShipSunk,
} from "@/lib/battleship-logic"
import { ShipIcon, Target, Trophy } from "lucide-react"

type GamePhase = "placement" | "ready" | "playing" | "finished"

export function BattleshipGame() {
  const [phase, setPhase] = useState<GamePhase>("placement")
  const [playerBoard, setPlayerBoard] = useState<Board>(createBoard())
  const [aiBoard, setAIBoard] = useState<Board>(createBoard())
  const [playerTracking, setPlayerTracking] = useState<Board>(createBoard())
  const [aiTracking, setAITracking] = useState<Board>(createBoard())
  const [playerShips, setPlayerShips] = useState<Ship[]>([])
  const [aiShips, setAIShips] = useState<Ship[]>([])
  const [currentTurn, setCurrentTurn] = useState<"player" | "ai">("player")
  const [message, setMessage] = useState("Place your ships on the grid")
  const [winner, setWinner] = useState<"player" | "ai" | null>(null)
  const [shipsToPlace, setShipsToPlace] = useState<number[]>(SHIP_SIZES)
  const [aiState, setAIState] = useState<AIState>(createAIState())

  const handleShipsPlaced = (board: Board, ships: Ship[]) => {
    setPlayerBoard(board)
    setPlayerShips(ships)
    setMessage('Ships placed! Click "Confirm & Start" to begin the battle')
    setPhase("ready")
  }

  const startGame = () => {
    // AI places ships randomly
    const newAIBoard = createBoard()
    const aiShipsList = randomPlaceShips(newAIBoard, SHIP_SIZES)
    setAIBoard(newAIBoard)
    setAIShips(aiShipsList)
    setPhase("playing")
    setMessage("Battle started! Click on enemy grid to attack")
    setAIState(createAIState())
  }

  const handlePlayerAttack = (row: number, col: number) => {
    if (phase !== "playing" || currentTurn !== "player") return
    if (playerTracking[row][col] !== EMPTY) {
      setMessage("You already attacked this position!")
      return
    }

    const newAIBoard = [...aiBoard.map((r) => [...r])]
    const newTracking = [...playerTracking.map((r) => [...r])]

    if (aiBoard[row][col] === SHIP) {
      newAIBoard[row][col] = HIT
      newTracking[row][col] = HIT
      setAIBoard(newAIBoard)
      setPlayerTracking(newTracking)

      const sunkMessage = checkAndAnnounceSunk(newAIBoard, aiShips, row, col)
      setMessage(sunkMessage ? `HIT! ${sunkMessage}` : "HIT! 🎯")

      if (allShipsSunk(newAIBoard)) {
        setWinner("player")
        setPhase("finished")
        setMessage("Victory! You sank all enemy ships! 🏆")
        return
      }
    } else {
      newAIBoard[row][col] = MISS
      newTracking[row][col] = MISS
      setAIBoard(newAIBoard)
      setPlayerTracking(newTracking)
      setMessage("Miss! Enemy's turn...")
    }

    setCurrentTurn("ai")

    // AI turn after a delay
    setTimeout(() => {
      performAITurn()
    }, 1500)
  }

  const performAITurn = () => {
    const shipsRem = remainingShipSizes(playerBoard, playerShips)
    const [row, col] = aiGetShot(aiState, shipsRem)

    const newAIState = { ...aiState }
    newAIState.tried.add(`${row},${col}`)

    const newPlayerBoard = [...playerBoard.map((r) => [...r])]
    const newAITracking = [...aiTracking.map((r) => [...r])]

    if (playerBoard[row][col] === SHIP) {
      newPlayerBoard[row][col] = HIT
      newAITracking[row][col] = HIT
      setPlayerBoard(newPlayerBoard)
      setAITracking(newAITracking)

      newAIState.mode = "TARGET"
      aiAddTargets(newAIState, row, col, newPlayerBoard)

      const sunkMessage = checkAndAnnounceSunk(newPlayerBoard, playerShips, row, col)

      if (sunkMessage) {
        aiClearLineMemoryIfShipSunk(newAIState, newPlayerBoard)
      }

      setMessage(sunkMessage ? `Enemy HIT you! ${sunkMessage}` : "Enemy HIT your ship! 💥")

      if (allShipsSunk(newPlayerBoard)) {
        setWinner("ai")
        setPhase("finished")
        setMessage("Defeat! Enemy sank all your ships!")
        setAIState(newAIState)
        return
      }
    } else {
      newPlayerBoard[row][col] = MISS
      newAITracking[row][col] = MISS
      setPlayerBoard(newPlayerBoard)
      setAITracking(newAITracking)
      setMessage("Enemy missed! Your turn")
    }

    setAIState(newAIState)
    setCurrentTurn("player")
  }

  const resetGame = () => {
    setPhase("placement")
    setPlayerBoard(createBoard())
    setAIBoard(createBoard())
    setPlayerTracking(createBoard())
    setAITracking(createBoard())
    setPlayerShips([])
    setAIShips([])
    setCurrentTurn("player")
    setMessage("Place your ships on the grid")
    setWinner(null)
    setShipsToPlace(SHIP_SIZES)
    setAIState(createAIState())
  }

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
        playerShips={playerShips}
        aiShips={aiShips}
        playerBoard={playerBoard}
        aiBoard={aiBoard}
      />

      {phase === "placement" && <ShipPlacement onComplete={handleShipsPlaced} />}

      {phase === "ready" && (
        <Card className="p-8 text-center max-w-md mx-auto">
          <h2 className="text-2xl font-bold mb-4">Ready for Battle?</h2>
          <p className="text-muted-foreground mb-6">
            Your ships are in position. The enemy is preparing their fleet. Start the battle when you're ready!
          </p>
          <Button onClick={startGame} size="lg" className="w-full">
            <Target className="mr-2 h-5 w-5" />
            Confirm & Start Battle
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
                {currentTurn === "player" && phase === "playing" ? "Select Target" : "Stand By"}
              </div>
            </div>
            <GameBoard
              board={playerTracking}
              showShips={false}
              interactive={phase === "playing" && currentTurn === "player"}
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
