import streamlit as st
import battleship_game as bg
from typing import Optional

# Page config
st.set_page_config(page_title="Battleship Game", layout="wide", page_icon="🚢")

# Custom CSS
st.markdown("""
<style>
    .stButton button {
        width: 100%;
        height: 50px;
        font-size: 18px;
    }
    .grid-cell {
        width: 40px;
        height: 40px;
        border: 1px solid #0ea5e9;
        display: inline-block;
        text-align: center;
        line-height: 40px;
        margin: 1px;
        font-size: 20px;
    }
    .cell-empty {
        background-color: #0c4a6e;
        color: #0c4a6e;
    }
    .cell-ship {
        background-color: #475569;
        color: #475569;
    }
    .cell-miss {
        background-color: #1e40af;
        color: white;
    }
    .cell-hit {
        background-color: #dc2626;
        color: white;
    }
    .ship-button {
        padding: 10px 20px;
        margin: 5px;
        border: 2px solid #0ea5e9;
        border-radius: 8px;
        background-color: #1e3a8a;
        color: white;
        font-size: 16px;
    }
    .ship-button-selected {
        background-color: #0ea5e9;
        border-color: #38bdf8;
    }
    .ship-button-placed {
        background-color: #064e3b;
        border-color: #10b981;
    }
    h1, h2, h3 {
        color: #0ea5e9;
    }
</style>
""", unsafe_allow_html=True)

# Initialize session state
if 'game' not in st.session_state:
    st.session_state.game = bg.BattleshipGame()
    st.session_state.phase = 'placement'  # placement, battle
    st.session_state.selected_ship = None
    st.session_state.ship_index = 0
    st.session_state.orientation = 'horizontal'
    st.session_state.placed_ships = []
    st.session_state.message = "Select a ship and click on the grid to place it"
    st.session_state.player_turn = True

def reset_game():
    st.session_state.game = bg.BattleshipGame()
    st.session_state.phase = 'placement'
    st.session_state.selected_ship = None
    st.session_state.ship_index = 0
    st.session_state.orientation = 'horizontal'
    st.session_state.placed_ships = []
    st.session_state.message = "Select a ship and click on the grid to place it"
    st.session_state.player_turn = True

def render_cell(cell_value: int, is_player_board: bool, show_ships: bool = True) -> str:
    """Render a single cell"""
    if cell_value == bg.EMPTY:
        return '<div class="grid-cell cell-empty">~</div>'
    elif cell_value == bg.SHIP:
        if show_ships:
            return '<div class="grid-cell cell-ship">■</div>'
        else:
            return '<div class="grid-cell cell-empty">~</div>'
    elif cell_value == bg.MISS:
        return '<div class="grid-cell cell-miss">○</div>'
    elif cell_value == bg.HIT:
        return '<div class="grid-cell cell-hit">✕</div>'
    return '<div class="grid-cell cell-empty">~</div>'

def render_board(board: list, attacks: list, title: str, show_ships: bool = True):
    """Render a game board"""
    st.markdown(f"### {title}")
    
    # Column headers
    header = '<div style="margin-left: 25px;">'
    for col in range(bg.GRID_SIZE):
        header += f'<div class="grid-cell" style="background-color: transparent; border: none; color: #0ea5e9;">{col}</div>'
    header += '</div>'
    st.markdown(header, unsafe_allow_html=True)
    
    # Board rows
    for row in range(bg.GRID_SIZE):
        row_html = f'<div><span style="color: #0ea5e9; font-size: 20px; width: 25px; display: inline-block;">{row}</span>'
        for col in range(bg.GRID_SIZE):
            if show_ships:
                cell_value = board[row][col]
            else:
                cell_value = attacks[row][col]
            row_html += render_cell(cell_value, True, show_ships)
        row_html += '</div>'
        st.markdown(row_html, unsafe_allow_html=True)

# Main UI
st.title("🚢 Battleship Game")

# Sidebar
with st.sidebar:
    st.header("Game Controls")
    
    if st.button("🔄 New Game"):
        reset_game()
        st.rerun()
    
    st.divider()
    
    st.markdown(f"**Phase:** {st.session_state.phase.title()}")
    st.markdown(f"**Message:** {st.session_state.message}")
    
    if st.session_state.phase == 'battle':
        game = st.session_state.game
        player_remaining = game.get_remaining_ship_sizes(game.player_board)
        computer_remaining = game.get_remaining_ship_sizes(game.computer_board)
        
        st.divider()
        st.markdown("### Fleet Status")
        st.markdown(f"**Your Ships:** {len(player_remaining)}")
        st.markdown(f"**Enemy Ships:** {len(computer_remaining)}")

# Placement Phase
if st.session_state.phase == 'placement':
    st.header("Ship Placement")
    
    col1, col2 = st.columns([1, 2])
    
    with col1:
        st.subheader("Select Ship")
        
        # Orientation toggle
        if st.button(f"Orientation: {'Horizontal ⮕' if st.session_state.orientation == 'horizontal' else 'Vertical ⬇'}"):
            st.session_state.orientation = 'vertical' if st.session_state.orientation == 'horizontal' else 'horizontal'
            st.rerun()
        
        st.divider()
        
        # Ship selection
        for i, size in enumerate(bg.SHIP_SIZES):
            ship_name = bg.SHIP_NAMES.get(size, f"Ship ({size})")
            if i < len(bg.SHIP_SIZES) - 1 and bg.SHIP_SIZES[i] == bg.SHIP_SIZES[i + 1]:
                ship_name += f" #{i - 1 if i == 2 else 1}"
            
            if i in st.session_state.placed_ships:
                st.success(f"✓ {ship_name} - Size {size}")
            elif st.button(f"{ship_name} - Size {size}", key=f"ship_{i}"):
                st.session_state.selected_ship = i
                st.session_state.message = f"Place {ship_name} ({st.session_state.orientation})"
                st.rerun()
        
        st.divider()
        
        if len(st.session_state.placed_ships) == len(bg.SHIP_SIZES):
            if st.button("✓ Confirm Placement", type="primary"):
                # Place computer ships
                st.session_state.game.place_ships_randomly(st.session_state.game.computer_board)
                st.session_state.phase = 'battle'
                st.session_state.game.game_started = True
                st.session_state.message = "Battle started! Your turn."
                st.rerun()
    
    with col2:
        st.subheader("Your Board")
        
        # Create clickable grid for placement
        for row in range(bg.GRID_SIZE):
            cols = st.columns(bg.GRID_SIZE)
            for col in range(bg.GRID_SIZE):
                with cols[col]:
                    cell = st.session_state.game.player_board[row][col]
                    button_label = "■" if cell == bg.SHIP else "~"
                    
                    if st.button(button_label, key=f"place_{row}_{col}"):
                        if st.session_state.selected_ship is not None:
                            ship_index = st.session_state.selected_ship
                            ship_size = bg.SHIP_SIZES[ship_index]
                            horizontal = st.session_state.orientation == 'horizontal'
                            
                            if st.session_state.game.place_ship(
                                st.session_state.game.player_board,
                                row, col, ship_size, horizontal
                            ):
                                st.session_state.placed_ships.append(ship_index)
                                st.session_state.selected_ship = None
                                st.session_state.message = f"Ship placed! {len(bg.SHIP_SIZES) - len(st.session_state.placed_ships)} ships remaining"
                                st.rerun()
                            else:
                                st.session_state.message = "Invalid placement! Try another position."
                                st.rerun()

# Battle Phase
elif st.session_state.phase == 'battle':
    if not st.session_state.game.game_over:
        st.header("Battle Phase")
        
        col1, col2 = st.columns(2)
        
        with col1:
            st.subheader("Your Board")
            render_board(
                st.session_state.game.player_board,
                st.session_state.game.computer_attacks,
                "",
                show_ships=True
            )
        
        with col2:
            st.subheader("Enemy Waters")
            
            if st.session_state.player_turn:
                # Create clickable grid for attacks
                for row in range(bg.GRID_SIZE):
                    cols = st.columns(bg.GRID_SIZE)
                    for col in range(bg.GRID_SIZE):
                        with cols[col]:
                            attack_cell = st.session_state.game.player_attacks[row][col]
                            
                            if attack_cell == bg.EMPTY:
                                if st.button("~", key=f"attack_{row}_{col}"):
                                    result = st.session_state.game.process_player_attack(row, col)
                                    
                                    if result['is_hit']:
                                        if result['is_sunk']:
                                            ship_name = bg.SHIP_NAMES.get(result['ship_size'], "Ship")
                                            st.session_state.message = f"💥 Hit! Enemy {ship_name} destroyed!"
                                        else:
                                            st.session_state.message = "💥 Hit!"
                                    else:
                                        st.session_state.message = "💦 Miss!"
                                    
                                    if st.session_state.game.game_over:
                                        st.session_state.message = "🎉 Victory! You sunk all enemy ships!"
                                        st.rerun()
                                    
                                    # Computer's turn
                                    st.session_state.player_turn = False
                                    st.rerun()
                            elif attack_cell == bg.MISS:
                                st.markdown('<div class="grid-cell cell-miss">○</div>', unsafe_allow_html=True)
                            elif attack_cell == bg.HIT:
                                st.markdown('<div class="grid-cell cell-hit">✕</div>', unsafe_allow_html=True)
            else:
                render_board(
                    st.session_state.game.computer_board,
                    st.session_state.game.player_attacks,
                    "",
                    show_ships=False
                )
    else:
        st.header("Game Over!")
        winner = st.session_state.game.winner
        if winner == "Player":
            st.success("🎉 Congratulations! You won!")
        else:
            st.error("💔 The computer won. Better luck next time!")
        
        col1, col2 = st.columns(2)
        
        with col1:
            st.subheader("Your Board")
            render_board(
                st.session_state.game.player_board,
                st.session_state.game.computer_attacks,
                "",
                show_ships=True
            )
        
        with col2:
            st.subheader("Enemy Board (Revealed)")
            render_board(
                st.session_state.game.computer_board,
                st.session_state.game.player_attacks,
                "",
                show_ships=True
            )

# Auto-execute computer turn
if st.session_state.phase == 'battle' and not st.session_state.player_turn and not st.session_state.game.game_over:
    import time
    time.sleep(0.5)
    
    result = st.session_state.game.process_computer_attack()
    
    if result['is_hit']:
        if result['is_sunk']:
            ship_name = bg.SHIP_NAMES.get(result['ship_size'], "Ship")
            st.session_state.message = f"🎯 Computer hit and sunk your {ship_name}!"
        else:
            st.session_state.message = "🎯 Computer scored a hit!"
    else:
        st.session_state.message = "Computer missed. Your turn!"
    
    if st.session_state.game.game_over:
        st.session_state.message = "💔 Defeat! All your ships have been destroyed."
    
    st.session_state.player_turn = True
    st.rerun()
