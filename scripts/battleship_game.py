import random
from typing import List, Tuple, Optional, Set
import copy

# Constants
GRID_SIZE = 10
SHIP_SIZES = [5, 4, 3, 3, 2]
SHIP_NAMES = {5: "Carrier", 4: "Battleship", 3: "Cruiser", 2: "Destroyer"}

# Cell states
EMPTY = 0
SHIP = 1
MISS = 2
HIT = 3

class BattleshipGame:
    def __init__(self):
        self.player_board = [[EMPTY] * GRID_SIZE for _ in range(GRID_SIZE)]
        self.computer_board = [[EMPTY] * GRID_SIZE for _ in range(GRID_SIZE)]
        self.player_attacks = [[EMPTY] * GRID_SIZE for _ in range(GRID_SIZE)]
        self.computer_attacks = [[EMPTY] * GRID_SIZE for _ in range(GRID_SIZE)]
        
        # AI state for hunt/target algorithm
        self.target_stack = []
        self.hit_cells = []
        self.tested_directions = set()
        
        self.game_started = False
        self.game_over = False
        self.winner = None
        
    def is_valid_placement(self, board: List[List[int]], row: int, col: int, 
                          size: int, horizontal: bool) -> bool:
        """Check if ship placement is valid"""
        if horizontal:
            if col + size > GRID_SIZE:
                return False
            for c in range(col, col + size):
                if board[row][c] != EMPTY:
                    return False
        else:
            if row + size > GRID_SIZE:
                return False
            for r in range(row, row + size):
                if board[r][col] != EMPTY:
                    return False
        return True
    
    def place_ship(self, board: List[List[int]], row: int, col: int, 
                   size: int, horizontal: bool) -> bool:
        """Place a ship on the board"""
        if not self.is_valid_placement(board, row, col, size, horizontal):
            return False
        
        if horizontal:
            for c in range(col, col + size):
                board[row][c] = SHIP
        else:
            for r in range(row, row + size):
                board[r][col] = SHIP
        return True
    
    def place_ships_randomly(self, board: List[List[int]]):
        """Randomly place all ships on the board"""
        for size in SHIP_SIZES:
            placed = False
            while not placed:
                row = random.randint(0, GRID_SIZE - 1)
                col = random.randint(0, GRID_SIZE - 1)
                horizontal = random.choice([True, False])
                placed = self.place_ship(board, row, col, size, horizontal)
    
    def get_ship_at_position(self, board: List[List[int]], row: int, col: int) -> Set[Tuple[int, int]]:
        """Get all cells of the ship at the given position"""
        if board[row][col] not in [SHIP, HIT]:
            return set()
        
        ship_cells = {(row, col)}
        
        # Check horizontal
        for c in range(col - 1, -1, -1):
            if board[row][c] in [SHIP, HIT]:
                ship_cells.add((row, c))
            else:
                break
        for c in range(col + 1, GRID_SIZE):
            if board[row][c] in [SHIP, HIT]:
                ship_cells.add((row, c))
            else:
                break
        
        # Check vertical
        for r in range(row - 1, -1, -1):
            if board[r][col] in [SHIP, HIT]:
                ship_cells.add((r, col))
            else:
                break
        for r in range(row + 1, GRID_SIZE):
            if board[r][col] in [SHIP, HIT]:
                ship_cells.add((r, col))
            else:
                break
        
        return ship_cells
    
    def is_ship_sunk(self, board: List[List[int]], row: int, col: int) -> bool:
        """Check if the ship at the given position is sunk"""
        ship_cells = self.get_ship_at_position(board, row, col)
        return all(board[r][c] == HIT for r, c in ship_cells)
    
    def attack(self, board: List[List[int]], attacks: List[List[int]], 
               row: int, col: int) -> Tuple[bool, bool, Optional[int]]:
        """
        Attack a cell on the board
        Returns: (is_hit, is_sunk, ship_size)
        """
        if attacks[row][col] != EMPTY:
            return False, False, None
        
        if board[row][col] == SHIP:
            board[row][col] = HIT
            attacks[row][col] = HIT
            
            # Check if ship is sunk
            ship_cells = self.get_ship_at_position(board, row, col)
            is_sunk = all(board[r][c] == HIT for r, c in ship_cells)
            ship_size = len(ship_cells) if is_sunk else None
            
            return True, is_sunk, ship_size
        else:
            attacks[row][col] = MISS
            return False, False, None
    
    def get_remaining_ship_sizes(self, board: List[List[int]]) -> List[int]:
        """Get sizes of ships that are not fully sunk"""
        ship_cells_found = set()
        remaining_sizes = []
        
        for row in range(GRID_SIZE):
            for col in range(GRID_SIZE):
                if board[row][col] in [SHIP, HIT] and (row, col) not in ship_cells_found:
                    ship_cells = self.get_ship_at_position(board, row, col)
                    ship_cells_found.update(ship_cells)
                    
                    # Check if any cell is still SHIP (not fully hit)
                    if any(board[r][c] == SHIP for r, c in ship_cells):
                        remaining_sizes.append(len(ship_cells))
        
        return sorted(remaining_sizes)
    
    def get_parity_cells(self, attacks: List[List[int]], smallest_ship: int) -> List[Tuple[int, int]]:
        """Get cells following parity pattern based on smallest remaining ship"""
        parity_cells = []
        for row in range(GRID_SIZE):
            for col in range(GRID_SIZE):
                if attacks[row][col] == EMPTY and (row + col) % smallest_ship == 0:
                    parity_cells.append((row, col))
        return parity_cells
    
    def get_adjacent_cells(self, row: int, col: int, attacks: List[List[int]]) -> List[Tuple[int, int]]:
        """Get valid adjacent cells that haven't been attacked"""
        adjacent = []
        directions = [(0, 1), (0, -1), (1, 0), (-1, 0)]
        
        for dr, dc in directions:
            new_row, new_col = row + dr, col + dc
            if (0 <= new_row < GRID_SIZE and 0 <= new_col < GRID_SIZE and 
                attacks[new_row][new_col] == EMPTY):
                adjacent.append((new_row, new_col))
        
        return adjacent
    
    def extend_line(self, attacks: List[List[int]]) -> Optional[Tuple[int, int]]:
        """Extend along a line of hits"""
        if len(self.hit_cells) < 2:
            return None
        
        # Determine if horizontal or vertical line
        rows = [r for r, c in self.hit_cells]
        cols = [c for r, c in self.hit_cells]
        
        if len(set(rows)) == 1:  # Horizontal line
            row = rows[0]
            min_col, max_col = min(cols), max(cols)
            
            # Try extending left
            if min_col > 0 and attacks[row][min_col - 1] == EMPTY:
                return (row, min_col - 1)
            # Try extending right
            if max_col < GRID_SIZE - 1 and attacks[row][max_col + 1] == EMPTY:
                return (row, max_col + 1)
        
        elif len(set(cols)) == 1:  # Vertical line
            col = cols[0]
            min_row, max_row = min(rows), max(rows)
            
            # Try extending up
            if min_row > 0 and attacks[min_row - 1][col] == EMPTY:
                return (min_row - 1, col)
            # Try extending down
            if max_row < GRID_SIZE - 1 and attacks[max_row + 1][col] == EMPTY:
                return (max_row + 1, col)
        
        return None
    
    def computer_move(self) -> Tuple[int, int]:
        """AI makes a move using hunt/target algorithm"""
        # Target mode: extend line if we have multiple hits
        if len(self.hit_cells) >= 2:
            target = self.extend_line(self.computer_attacks)
            if target:
                return target
        
        # Target mode: use target stack
        if self.target_stack:
            return self.target_stack.pop()
        
        # Hunt mode: use parity
        remaining_sizes = self.get_remaining_ship_sizes(self.player_board)
        smallest_ship = min(remaining_sizes) if remaining_sizes else 2
        
        parity_cells = self.get_parity_cells(self.computer_attacks, smallest_ship)
        if parity_cells:
            return random.choice(parity_cells)
        
        # Fallback: random untried cell
        untried = [(r, c) for r in range(GRID_SIZE) for c in range(GRID_SIZE) 
                   if self.computer_attacks[r][c] == EMPTY]
        return random.choice(untried) if untried else (0, 0)
    
    def process_computer_attack(self) -> dict:
        """Computer makes an attack and returns result"""
        row, col = self.computer_move()
        is_hit, is_sunk, ship_size = self.attack(
            self.player_board, self.computer_attacks, row, col
        )
        
        result = {
            'row': row,
            'col': col,
            'is_hit': is_hit,
            'is_sunk': is_sunk,
            'ship_size': ship_size
        }
        
        if is_hit:
            self.hit_cells.append((row, col))
            if not is_sunk:
                # Add adjacent cells to target stack
                adjacent = self.get_adjacent_cells(row, col, self.computer_attacks)
                self.target_stack.extend(adjacent)
        
        if is_sunk:
            # Clear AI memory for this ship
            ship_cells = self.get_ship_at_position(self.player_board, row, col)
            self.hit_cells = [cell for cell in self.hit_cells if cell not in ship_cells]
            self.target_stack = [cell for cell in self.target_stack if cell not in ship_cells]
        
        # Check for game over
        if all(cell != SHIP for row in self.player_board for cell in row):
            self.game_over = True
            self.winner = "Computer"
        
        return result
    
    def process_player_attack(self, row: int, col: int) -> dict:
        """Player makes an attack and returns result"""
        is_hit, is_sunk, ship_size = self.attack(
            self.computer_board, self.player_attacks, row, col
        )
        
        result = {
            'row': row,
            'col': col,
            'is_hit': is_hit,
            'is_sunk': is_sunk,
            'ship_size': ship_size
        }
        
        # Check for game over
        if all(cell != SHIP for row in self.computer_board for cell in row):
            self.game_over = True
            self.winner = "Player"
        
        return result
    
    def check_winner(self) -> Optional[str]:
        """Check if there's a winner"""
        player_has_ships = any(cell == SHIP for row in self.player_board for cell in row)
        computer_has_ships = any(cell == SHIP for row in self.computer_board for cell in row)
        
        if not player_has_ships:
            return "Computer"
        elif not computer_has_ships:
            return "Player"
        return None
