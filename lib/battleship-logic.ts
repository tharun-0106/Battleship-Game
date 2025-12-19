export const BOARD_SIZE = 10
export const SHIP_SIZES = [5, 4, 3, 3, 2]

export const EMPTY = "."
export const SHIP = "S"
export const HIT = "X"
export const MISS = "O"

export type Board = string[][]
export type Ship = [number, number][]

export function createBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => EMPTY))
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE
}

export function canPlaceShip(board: Board, r: number, c: number, length: number, orientation: "H" | "V"): boolean {
  if (orientation === "H") {
    if (c + length > BOARD_SIZE) return false
    for (let i = 0; i < length; i++) {
      if (board[r][c + i] !== EMPTY) return false
    }
  } else {
    if (r + length > BOARD_SIZE) return false
    for (let i = 0; i < length; i++) {
      if (board[r + i][c] !== EMPTY) return false
    }
  }
  return true
}

export function placeShip(board: Board, r: number, c: number, length: number, orientation: "H" | "V"): void {
  if (orientation === "H") {
    for (let i = 0; i < length; i++) {
      board[r][c + i] = SHIP
    }
  } else {
    for (let i = 0; i < length; i++) {
      board[r + i][c] = SHIP
    }
  }
}

export function randomPlaceShips(board: Board, shipSizes: number[]): Ship[] {
  const ships: Ship[] = []

  for (const length of shipSizes) {
    let placed = false
    while (!placed) {
      const r = Math.floor(Math.random() * BOARD_SIZE)
      const c = Math.floor(Math.random() * BOARD_SIZE)
      const orientation = Math.random() < 0.5 ? "H" : "V"

      if (canPlaceShip(board, r, c, length, orientation)) {
        const shipCells: Ship = []
        if (orientation === "H") {
          for (let i = 0; i < length; i++) {
            board[r][c + i] = SHIP
            shipCells.push([r, c + i])
          }
        } else {
          for (let i = 0; i < length; i++) {
            board[r + i][c] = SHIP
            shipCells.push([r + i, c])
          }
        }
        ships.push(shipCells)
        placed = true
      }
    }
  }

  return ships
}

export function extractShips(board: Board): Ship[] {
  const visited: boolean[][] = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false))
  const ships: Ship[] = []

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === SHIP && !visited[r][c]) {
        const stack: [number, number][] = [[r, c]]
        visited[r][c] = true
        const cells: Ship = []

        while (stack.length > 0) {
          const [cr, cc] = stack.pop()!
          cells.push([cr, cc])

          const neighbors: [number, number][] = [
            [cr - 1, cc],
            [cr + 1, cc],
            [cr, cc - 1],
            [cr, cc + 1],
          ]

          for (const [nr, nc] of neighbors) {
            if (inBounds(nr, nc) && !visited[nr][nc] && board[nr][nc] === SHIP) {
              visited[nr][nc] = true
              stack.push([nr, nc])
            }
          }
        }

        ships.push(cells)
      }
    }
  }

  return ships
}

export function remainingShipSizes(board: Board, ships: Ship[]): number[] {
  const sizes: number[] = []

  for (const ship of ships) {
    const hasUnhitCell = ship.some(([r, c]) => board[r][c] === SHIP)
    if (hasUnhitCell) {
      sizes.push(ship.length)
    }
  }

  sizes.sort((a, b) => b - a)
  return sizes
}

export function allShipsSunk(board: Board): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === SHIP) {
        return false
      }
    }
  }
  return true
}

export function checkAndAnnounceSunk(board: Board, ships: Ship[], r: number, c: number): string | null {
  for (const ship of ships) {
    if (ship.some(([sr, sc]) => sr === r && sc === c)) {
      const allHit = ship.every(([sr, sc]) => board[sr][sc] === HIT)
      if (allHit) {
        return `Ship of size ${ship.length} destroyed!`
      }
      break
    }
  }
  return null
}

export interface AIState {
  mode: "HUNT" | "TARGET"
  targetStack: [number, number][]
  tried: Set<string>
  lastHits: [number, number][]
}

export function createAIState(): AIState {
  return {
    mode: "HUNT",
    targetStack: [],
    tried: new Set<string>(),
    lastHits: [],
  }
}

function aiParityCells(tried: Set<string>, smallestShipLen: number): [number, number][] {
  const candidates: [number, number][] = []
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const key = `${r},${c}`
      if (!tried.has(key) && (r + c) % smallestShipLen === 0) {
        candidates.push([r, c])
      }
    }
  }
  // Shuffle the candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  return candidates
}

export function aiGetShot(aiState: AIState, shipsRemainingSizes: number[]): [number, number] {
  // If in TARGET mode, exhaust target stack first
  while (aiState.mode === "TARGET" && aiState.targetStack.length > 0) {
    const target = aiState.targetStack.pop()!
    const [r, c] = target
    const key = `${r},${c}`
    if (!aiState.tried.has(key) && inBounds(r, c)) {
      return [r, c]
    }
  }

  // No targets left, back to HUNT mode
  aiState.mode = "HUNT"

  const smallestShip = shipsRemainingSizes.length > 0 ? Math.min(...shipsRemainingSizes) : 2
  const parityCandidates = aiParityCells(aiState.tried, smallestShip)

  // Prefer parity cells
  if (parityCandidates.length > 0) {
    return parityCandidates[0]
  }

  // Fallback: any random untried cell
  while (true) {
    const r = Math.floor(Math.random() * BOARD_SIZE)
    const c = Math.floor(Math.random() * BOARD_SIZE)
    const key = `${r},${c}`
    if (!aiState.tried.has(key)) {
      return [r, c]
    }
  }
}

export function aiAddTargets(aiState: AIState, r: number, c: number, playerBoard: Board): void {
  aiState.lastHits.push([r, c])

  // If multiple hits, try to determine orientation
  if (aiState.lastHits.length >= 2) {
    const [r1, c1] = aiState.lastHits[aiState.lastHits.length - 2]
    const [r2, c2] = aiState.lastHits[aiState.lastHits.length - 1]

    if (r1 === r2) {
      // Horizontal line detected
      for (const dc of [-1, 1]) {
        const nc = c2 + dc
        const key = `${r2},${nc}`
        if (inBounds(r2, nc) && !aiState.tried.has(key)) {
          if (playerBoard[r2][nc] === EMPTY || playerBoard[r2][nc] === SHIP) {
            aiState.targetStack.push([r2, nc])
          }
        }
      }
      return
    } else if (c1 === c2) {
      // Vertical line detected
      for (const dr of [-1, 1]) {
        const nr = r2 + dr
        const key = `${nr},${c2}`
        if (inBounds(nr, c2) && !aiState.tried.has(key)) {
          if (playerBoard[nr][c2] === EMPTY || playerBoard[nr][c2] === SHIP) {
            aiState.targetStack.push([nr, c2])
          }
        }
      }
      return
    }
  }

  // Otherwise, add all four neighbors
  const neighbors: [number, number][] = [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ]

  for (const [nr, nc] of neighbors) {
    const key = `${nr},${nc}`
    if (inBounds(nr, nc) && !aiState.tried.has(key)) {
      if (playerBoard[nr][nc] === EMPTY || playerBoard[nr][nc] === SHIP) {
        aiState.targetStack.push([nr, nc])
      }
    }
  }
}

export function aiClearLineMemoryIfShipSunk(aiState: AIState, playerBoard: Board): void {
  const remainingHits: [number, number][] = []
  for (const [r, c] of aiState.lastHits) {
    if (playerBoard[r][c] === HIT) {
      remainingHits.push([r, c])
    }
  }
  aiState.lastHits = remainingHits
  if (aiState.lastHits.length === 0) {
    aiState.mode = "HUNT"
  }
}
