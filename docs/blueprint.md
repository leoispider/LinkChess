# **App Name**: LinkChess

## Core Features:

- Multiplayer Room Generation: Generates a unique URL for players to share and start a game. Players can join an existing game via the room URL.
- Profile Creation: Asks for a username on the first load and stores it in localStorage. It validates the new user via an AI Tool that assesses and assigns user flairs (Beginner, Intermediate, Advanced) according to the input from the user.
- Chess Gameplay Engine: Implements full chess rules, including check, mate, draw, stalemate, castling, en passant, and promotion using chess.js and react-chessboard.
- Premove Feature: Allows players to pre-select a move during their opponent's turn.
- Time Control and Countdown Clocks: Players can set time control with minutes and increment when creating a game, with countdown clocks displayed above the board.
- In-Game Actions: Includes buttons for Offer Draw, Resign, and Rematch.
- Text Chat: Provides a text chat panel for communication between players.

## Style Guidelines:

- Primary color: Muted violet (#A897C5) to promote calm focus.
- Background color: Light gray (#F4F3F6), a desaturated variant of the primary color to minimize distraction.
- Accent color: Warm orange (#E07A5F) to highlight interactive elements and calls to action.
- Body and headline font: 'Inter', a grotesque-style sans-serif known for its modern and neutral appearance.
- Use elegant, minimalist icons to represent game actions and settings.
- Employ a modern minimalist design with soft shadows, rounded corners, and a neutral palette. Implement a responsive layout optimized for mobile devices.
- Use smooth transitions and subtle hover effects to enhance the user experience without being distracting.