"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { GameBoard } from "@/components/game-board"
import {
  createBoard,
  canPlaceShip,
  placeShip,
  extractShips,
  type Board,
  type Ship,
  SHIP_SIZES,
} from "@/lib/battleship-logic"
import { RotateCw, Check } from "lucide-react"

interface ShipPlacementProps {
  onComplete: (board: Board, ships: Ship[]) => void
}

const SHIP_NAMES: Record<number, string> = {
  5: "Carrier",
  4: "Battleship",
  3: "Cruiser",
  2: "Destroyer",
}

export function ShipPlacement({ onComplete }: ShipPlacementProps) {
  const [board, setBoard] = useState<Board>(createBoard())
  const [selectedShipIndex, setSelectedShipIndex] = useState<number | null>(null)
  const [orientation, setOrientation] = useState<"H" | "V">("H")
  const [placedShips, setPlacedShips] = useState<number[]>([])
  const [hoveredCells, setHoveredCells] = useState<[number, number][]>([])

  const remainingShips = SHIP_SIZES.filter((_, idx) => !placedShips.includes(idx))
  const selectedShip = selectedShipIndex !== null ? SHIP_SIZES[selectedShipIndex] : null

  const handleCellHover = (row: number, col: number) => {
    if (row === -1 || col === -1) {
      setHoveredCells([])
      return
    }

    if (!selectedShip) {
      setHoveredCells([])
      return
    }

    const cells: [number, number][] = []
    const canPlace = canPlaceShip(board, row, col, selectedShip, orientation)

    if (canPlace) {
      if (orientation === "H") {
        for (let i = 0; i < selectedShip; i++) {
          cells.push([row, col + i])
        }
      } else {
        for (let i = 0; i < selectedShip; i++) {
          cells.push([row + i, col])
        }
      }
    }

    setHoveredCells(cells)
  }

  const handleCellClick = (row: number, col: number) => {
    if (selectedShipIndex === null) return

    const shipSize = SHIP_SIZES[selectedShipIndex]

    if (canPlaceShip(board, row, col, shipSize, orientation)) {
      const newBoard = board.map((r) => [...r])
      placeShip(newBoard, row, col, shipSize, orientation)
      setBoard(newBoard)

      const newPlacedShips = [...placedShips, selectedShipIndex]
      setPlacedShips(newPlacedShips)

      const nextUnplacedIndex = SHIP_SIZES.findIndex((_, idx) => !newPlacedShips.includes(idx))
      setSelectedShipIndex(nextUnplacedIndex === -1 ? null : nextUnplacedIndex)
      setHoveredCells([])
    }
  }

  const handleComplete = () => {
    const ships = extractShips(board)
    onComplete(board, ships)
  }

  const toggleOrientation = () => {
    setOrientation(orientation === "H" ? "V" : "H")
    setHoveredCells([])
  }

  const allShipsPlaced = remainingShips.length === 0

  return (
    <div className="grid lg:grid-cols-[1fr,320px] gap-6">
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold mb-2">Place Your Fleet</h2>
          <p className="text-sm text-muted-foreground">
            Select a ship from the right panel, then click on the grid to place it. Use the rotate button to change
            orientation.
          </p>
        </div>
        <GameBoard
          board={board}
          showShips={true}
          interactive={true}
          onCellClick={handleCellClick}
          onCellHover={handleCellHover}
          hoveredCells={hoveredCells}
        />
      </Card>

      <div className="space-y-4">
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4">Ship Selection</h3>
          <div className="space-y-3">
            {SHIP_SIZES.map((size, idx) => {
              const isPlaced = placedShips.includes(idx)
              const isSelected = selectedShipIndex === idx && !isPlaced

              return (
                <button
                  key={idx}
                  onClick={() => !isPlaced && setSelectedShipIndex(idx)}
                  disabled={isPlaced}
                  className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : isPlaced
                        ? "border-border bg-muted opacity-50 cursor-not-allowed"
                        : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{SHIP_NAMES[size] || `Ship ${idx + 1}`}</div>
                      <div className="text-sm text-muted-foreground">Length: {size} cells</div>
                    </div>
                    {isPlaced && <Check className="w-5 h-5 text-accent" />}
                  </div>
                  <div className="mt-2 flex gap-1">
                    {Array.from({ length: size }).map((_, i) => (
                      <div key={i} className={`h-6 flex-1 rounded ${isPlaced ? "bg-accent" : "bg-primary"}`} />
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4">Controls</h3>
          <Button
            onClick={toggleOrientation}
            variant="outline"
            className="w-full mb-4 bg-transparent"
            disabled={!selectedShip}
          >
            <RotateCw className="mr-2 h-4 w-4" />
            Rotate ({orientation === "H" ? "Horizontal" : "Vertical"})
          </Button>
          <Button onClick={handleComplete} disabled={!allShipsPlaced} className="w-full" size="lg">
            <Check className="mr-2 h-5 w-5" />
            Confirm Placement
          </Button>
        </Card>

        <Card className="p-4 bg-muted/50">
          <div className="text-sm space-y-2">
            <p className="font-semibold">Ships remaining:</p>
            <p className="text-muted-foreground">
              {remainingShips.length === 0 ? "All ships placed!" : `${remainingShips.length} ship(s) to place`}
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
