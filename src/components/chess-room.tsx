"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import type { Piece, Square } from 'react-chessboard/dist/chessboard/types';
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from '@/components/ui/label';
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Crown, Flag, Handshake, Share2, Send, RotateCcw, User, Loader2, Settings, Eye } from 'lucide-react';
import { boardThemes } from '@/lib/board-themes';

interface Player {
  name: string;
  flair: string;
  color: 'w' | 'b';
}

interface ChatMessage {
  sender: string;
  message: string;
}

function PlayerCard({ player, time, initialTime, isActive }: { player: Player, time: number, initialTime: number, isActive: boolean }) {
  const progress = (time / initialTime) * 100;
  return (
    <div className={cn("flex items-center justify-between w-full max-w-lg px-2 transition-all", isActive ? "opacity-100" : "opacity-60")}>
      <div className="flex items-center gap-3">
        <Avatar className={cn("h-12 w-12 border-2", isActive ? "border-accent" : "border-transparent")}>
          <AvatarImage src={`https://api.dicebear.com/8.x/lorelei/svg?seed=${player.name}`} alt={player.name} data-ai-hint="person face" />
          <AvatarFallback><User /></AvatarFallback>
        </Avatar>
        <div>
          <p className="font-bold text-lg">{player.name}</p>
          <p className="text-sm text-muted-foreground">{player.flair}</p>
        </div>
      </div>
      <div className="bg-card/50 p-2 rounded-lg shadow-inner w-32 text-center">
        <p className="font-mono text-2xl font-bold tracking-widest">
            {Math.floor(time / 60)}:{String(time % 60).padStart(2, '0')}
        </p>
        <Progress value={progress} className="h-1 mt-1" />
      </div>
    </div>
  );
}

export function ChessRoom({ roomId, timeW, timeB, boardTheme: initialBoardTheme }: { roomId: string, timeW: number, timeB: number, boardTheme: string }) {
  const { toast } = useToast();
  const [game, setGame] = useState(new Chess());
  const [fen, setFen] = useState(game.fen());
  const [user, setUser] = useState<Player | null>(null);
  const [opponent, setOpponent] = useState<Player>({ name: "Opponent", flair: "N/A", color: 'b' });
  
  const initialTimes = useMemo(() => ({ w: timeW, b: timeB }), [timeW, timeB]);
  const [timers, setTimers] = useState(initialTimes);
  
  const [isGameOver, setIsGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [boardWidth, setBoardWidth] = useState(320);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [showLegalMoves, setShowLegalMoves] = useState(true);
  const [optionSquares, setOptionSquares] = useState({});

  const boardTheme = boardThemes[initialBoardTheme] || boardThemes['default'];

  // Client-side effects
  useEffect(() => {
    const storedUser = localStorage.getItem("linkchess_user");
    if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        // Simple logic: first player is white, second is black.
        // In a real app, this would be negotiated.
        setUser({ ...parsedUser, color: 'w' });
        setOpponent({ name: "Opponent", flair: "Waiting...", color: 'b' });
    } else {
        // Fallback for direct access
        const fallbackUser = { name: "Player 1", flair: "Beginner", color: 'w' as 'w' | 'b' };
        setUser(fallbackUser);
        localStorage.setItem("linkchess_user", JSON.stringify(fallbackUser));
    }

    function handleResize() {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        const size = Math.min(mainEl.clientWidth * 0.95, mainEl.clientHeight * 0.8, 800);
        setBoardWidth(size);
      }
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isGameOver || !gameStarted) return;
    
    const timer = setInterval(() => {
      // Don't start timer until black has made a move.
      if (game.history().length < 2) return;

      setTimers(prev => {
        const activePlayer = game.turn();
        if (prev[activePlayer] > 0) {
          return { ...prev, [activePlayer]: prev[activePlayer] - 1 };
        } else {
          setIsGameOver(true);
          toast({ title: "Time's up!", description: `${activePlayer === 'w' ? opponent.name : user?.name} wins on time.`});
          return prev;
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fen, isGameOver, game, toast, user, opponent, gameStarted]);


  const handleGameOver = useCallback(() => {
    let message = "Game Over";
    if (game.isCheckmate()) {
        const winner = game.turn() === 'w' ? opponent.name : user?.name;
        message = `Checkmate! ${winner} wins.`;
    } else if (game.isDraw()) {
        message = "Draw!";
    } else if (game.isStalemate()) {
        message = "Stalemate!";
    }
    toast({ title: "Game Over", description: message });
    setIsGameOver(true);
  }, [game, toast, user, opponent]);

  const makeMove = useCallback((move: string | { from: string; to: string; promotion?: string }) => {
    if(isGameOver) return null;
    
    const gameCopy = new Chess(game.fen());
    const result = gameCopy.move(move);
    if(result) {
        setGame(gameCopy);
        setFen(gameCopy.fen());
        setOptionSquares({});
        if (!gameStarted && gameCopy.history().length >= 1) setGameStarted(true);
        if (gameCopy.isGameOver()) handleGameOver();
    }
    return result;
  }, [game, isGameOver, handleGameOver, gameStarted]);
  
  function onPieceDragBegin(piece: Piece, sourceSquare: Square) {
    if (game.isGameOver() || game.turn() !== user?.color) return;
    getMoveOptions(sourceSquare);
  }

  function getMoveOptions(square: Square) {
    if (!showLegalMoves) return;
    const moves = game.moves({
      square,
      verbose: true,
    });
    if (moves.length === 0) {
      return;
    }

    const newSquares: any = {};
    moves.map((move) => {
      newSquares[move.to] = {
        background:
          game.get(move.to) && game.get(move.to).color !== game.get(square).color
            ? 'radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)'
            : 'radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)',
        borderRadius: '50%',
      };
      return move;
    });
    newSquares[square] = {
      background: 'rgba(255, 255, 0, 0.4)',
    };
    setOptionSquares(newSquares);
  }


  function onPieceDrop(sourceSquare: Square, targetSquare: Square, piece: Piece) {
    if (game.turn() !== user?.color) return false;
    if (piece.at(0) !== user?.color) return false;

    const move = makeMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q',
    });
    return move !== null;
  }
  
  function onSquareClick(square: Square) {
    if (game.turn() !== user?.color) return;

    function resetFirstPromotingMove() {
      setOptionSquares({});
    }

    // from square
    if (!optionSquares[square]) {
      getMoveOptions(square);
    }
    // to square
    else {
      const fromSquare = Object.keys(optionSquares).find(key => optionSquares[key]?.background.includes('rgba(255, 255, 0, 0.4)'));
      if(fromSquare) {
          const moveSuccessful = onPieceDrop(fromSquare as Square, square, game.get(fromSquare as Square) as Piece);
          if(!moveSuccessful) {
              resetFirstPromotingMove();
          }
      }
    }
  }


  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link Copied!", description: "Game link is ready to be shared." });
  };
  
  const handleReset = () => {
    const newGame = new Chess();
    setGame(newGame);
    setFen(newGame.fen());
    setTimers(initialTimes);
    setIsGameOver(false);
    setGameStarted(false);
    toast({ title: "Game Reset", description: "A new game has started." });
  }

  const handleSendChat = () => {
    if (chatInput.trim() && user) {
        setChatMessages([...chatMessages, {sender: user.name, message: chatInput}]);
        setChatInput("");
    }
  }

  if (!user) {
    return <div className="flex h-screen w-screen items-center justify-center"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }

  const whitePlayer = user.color === 'w' ? user : opponent;
  const blackPlayer = user.color === 'b' ? user : opponent;

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-background text-foreground p-2 sm:p-4 gap-4">
      <header className="flex lg:hidden items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold font-headline">LinkChess</h1>
          </div>
          <Button onClick={handleShare} variant="ghost" size="icon">
            <Share2 className="h-5 w-5" />
          </Button>
      </header>
      
      <main className="flex-grow flex flex-col items-center justify-center">
        <PlayerCard player={blackPlayer} time={timers.b} initialTime={initialTimes.b} isActive={game.turn() === 'b'} />
        <div className="my-2 shadow-2xl rounded-lg overflow-hidden">
          <Chessboard
            position={fen}
            onPieceDrop={onPieceDrop}
            onPieceDragBegin={onPieceDragBegin}
            onSquareClick={onSquareClick}
            boardWidth={boardWidth}
            boardOrientation={user.color === 'w' ? 'white' : 'black'}
            customBoardStyle={{ borderRadius: '0.8rem' }}
            customSquareStyles={{ ...optionSquares }}
            customDarkSquareStyle={boardTheme.dark}
            customLightSquareStyle={boardTheme.light}
            arePremovesAllowed={true}
          />
        </div>
        <PlayerCard player={whitePlayer} time={timers.w} initialTime={initialTimes.w} isActive={game.turn() === 'w'} />
      </main>

      <aside className="w-full lg:w-96 flex-shrink-0">
        <Card className="h-full flex flex-col shadow-xl bg-card">
          <CardHeader className="hidden lg:block">
            <div className="flex items-center gap-2">
                <Crown className="h-7 w-7 text-primary" />
                <CardTitle className="text-3xl font-bold font-headline">LinkChess</CardTitle>
            </div>
          </CardHeader>
          <Tabs defaultValue="actions" className="flex-grow flex flex-col p-2">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="actions">Actions</TabsTrigger>
              <TabsTrigger value="moves">Moves</TabsTrigger>
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="settings"><Settings /></TabsTrigger>
            </TabsList>
            <TabsContent value="actions" className="flex-grow mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" onClick={() => toast({title: "Draw offered!", description:"Waiting for opponent..."})}>
                        <Handshake className="mr-2 h-4 w-4" /> Offer Draw
                    </Button>
                    <Button variant="secondary" onClick={handleReset}>
                        <RotateCcw className="mr-2 h-4 w-4" /> Rematch
                    </Button>
                    <Button variant="destructive" onClick={() => toast({title: "You resigned!", description: "Better luck next time."})}>
                        <Flag className="mr-2 h-4 w-4" /> Resign
                    </Button>
                    <Button variant="secondary" onClick={handleShare}>
                        <Share2 className="mr-2 h-4 w-4" /> Share Game
                    </Button>
                </div>
                <Separator />
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <p className="font-semibold text-lg">{initialTimes.w / 60} | {initialTimes.b / 60 }</p>
                    <p className="text-sm text-muted-foreground">Blitz Game</p>
                </div>
            </TabsContent>
            <TabsContent value="moves" className="flex-grow mt-2">
                <ScrollArea className="h-full max-h-[50vh] lg:max-h-full rounded-md border">
                    <div className="p-2 space-y-1">
                    {game.history().length === 0 && <p className="text-muted-foreground text-center p-4">No moves yet.</p>}
                    {game.history({ verbose: true }).reduce<any[]>((acc, move, i) => {
                        if (i % 2 === 0) acc.push([move]);
                        else acc[acc.length - 1].push(move);
                        return acc;
                    }, []).map((turn, i) => (
                        <div key={i} className="flex justify-between items-center text-sm p-1 rounded-md hover:bg-muted/50">
                           <span className="text-muted-foreground w-8">{i + 1}.</span>
                           <span className="font-mono flex-1">{turn[0]?.san}</span>
                           <span className="font-mono flex-1">{turn[1]?.san || ""}</span>
                        </div>
                    ))}
                    </div>
                </ScrollArea>
            </TabsContent>
            <TabsContent value="chat" className="flex-grow flex flex-col mt-2 h-full max-h-[50vh] lg:max-h-full">
              <ScrollArea className="flex-grow p-2 rounded-md border">
                <div className="space-y-4 p-2">
                    {chatMessages.length === 0 && <p className="text-muted-foreground text-center p-4">Start a conversation!</p>}
                    {chatMessages.map((msg, i) => (
                        <div key={i} className="flex flex-col items-start">
                            <span className="text-xs font-bold text-muted-foreground">{msg.sender}</span>
                            <p className="text-sm bg-muted/50 p-2 rounded-md max-w-full break-words">{msg.message}</p>
                        </div>
                    ))}
                </div>
              </ScrollArea>
              <form onSubmit={(e) => { e.preventDefault(); handleSendChat(); }} className="p-2 flex gap-2 border-t">
                    <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Say something..." />
                    <Button type="submit"><Send className="h-4 w-4" /></Button>
              </form>
            </TabsContent>
            <TabsContent value="settings" className="flex-grow mt-4 space-y-4">
                 <Card>
                    <CardHeader>
                        <CardTitle>Game Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="show-legal-moves" className="flex items-center gap-2">
                                <Eye className="h-5 w-5" />
                                Show Legal Moves
                            </Label>
                            <Input
                                type="checkbox"
                                id="show-legal-moves"
                                checked={showLegalMoves}
                                onChange={(e) => {
                                    setShowLegalMoves(e.target.checked);
                                    if (!e.target.checked) setOptionSquares({});
                                }}
                                className="h-5 w-5"
                            />
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
          </Tabs>
        </Card>
      </aside>
    </div>
  );
}
