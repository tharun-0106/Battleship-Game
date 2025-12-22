# Battleship Game

A classic Battleship game with an intelligent AI opponent using hunt/target algorithm.

## Installation

1. Make sure you have Python 3.8+ installed
2. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running the Game

Navigate to the scripts folder and run:

```bash
cd scripts
streamlit run battleship_ui.py
```

The game will open in your default web browser at `http://localhost:8501`

## How to Play

1. **Ship Placement Phase**: 
   - Select a ship from the sidebar
   - Toggle orientation (Horizontal/Vertical)
   - Click on your grid to place the ship
   - Place all 5 ships, then click "Confirm Placement"

2. **Battle Phase**:
   - Click on the enemy grid to attack
   - Computer will respond with its own attack
   - Sink all enemy ships to win!

## Features

- Interactive web-based UI
- Intelligent AI using hunt/target algorithm with parity-based hunting
- Real-time game state updates
- Visual feedback for hits, misses, and sunk ships
- Fleet status tracking
