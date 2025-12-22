"use client"

import { cn } from "@/lib/utils"

const SHIP = "S"
const HIT = "X"
const MISS = "O"

type Board = string[][]

interface GameBoardProps {
  board: Board
  showShips: boolean
  interactive: boolean
  onCellClick: (row: number, col: number) => void
  onCellHover?: (row: number, col: number) => void
  hoveredCells?: [number, number][]
}

const COLUMNS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]

export function GameBoard({
  board,
  showShips,
  interactive,
  onCellClick,
  onCellHover,
  hoveredCells = [],
}: GameBoardProps) {
  const isCellHovered = (row: number, col: number) => {
    return hoveredCells.some(([r, c]) => r === row && c === col)
  }

  const getCellClassName = (cell: string, row: number, col: number) => {
    const isHovered = isCellHovered(row, col)

    if (cell === HIT) {
      return "bg-destructive border-destructive text-destructive-foreground"
    }
    if (cell === MISS) {
      return "bg-muted border-muted-foreground/30 text-muted-foreground"
    }
    if (cell === SHIP && showShips) {
      return "bg-accent border-accent text-accent-foreground"
    }
    if (isHovered && interactive) {
      return "bg-primary/20 border-primary scale-95"
    }
    return "bg-card border-border hover:border-primary/50"
  }

  const getCellContent = (cell: string) => {
    if (cell === HIT) return "✕"
    if (cell === MISS) return "○"
    return ""
  }

  const handleMouseLeave = () => {
    if (onCellHover) {
      onCellHover(-1, -1)
    }
  }

  return (
    <div className="inline-block" onMouseLeave={handleMouseLeave}>
      {/* Column headers */}
      <div className="grid grid-cols-[32px_repeat(10,1fr)] gap-0.5 mb-0.5">
        <div /> {/* Empty corner */}
        {COLUMNS.map((col) => (
          <div key={col} className="h-6 flex items-center justify-center text-xs font-semibold text-muted-foreground">
            {col}
          </div>
        ))}
      </div>

      {/* Board grid */}
      {board.map((row, rowIdx) => (
        <div key={rowIdx} className="grid grid-cols-[32px_repeat(10,1fr)] gap-0.5 mb-0.5">
          {/* Row header */}
          <div className="h-9 flex items-center justify-center text-xs font-semibold text-muted-foreground">
            {ROWS[rowIdx]}
          </div>

          {/* Row cells */}
          {row.map((cell, colIdx) => (
            <button
              key={colIdx}
              onClick={() => interactive && onCellClick(rowIdx, colIdx)}
              onMouseEnter={() => onCellHover?.(rowIdx, colIdx)}
              disabled={!interactive}
              className={cn(
                "h-9 w-9 rounded border-2 transition-all font-bold text-lg flex items-center justify-center",
                getCellClassName(cell, rowIdx, colIdx),
                interactive && "cursor-pointer hover:scale-95",
                !interactive && "cursor-default",
              )}
            >
              {getCellContent(cell)}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
