"use client";

import { useState, useEffect, useCallback } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import type { Piece, Square } from 'react-chessboard/dist/chessboard/types';
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Crown, Flag, Handshake, Share2, Send, RotateCcw, User, Loader2 } from 'lucide-react';

interface Player {
  name: string;
  flair: string;
}

interface ChatMessage {
  sender: string;
  message: string;
}

const GAME_TIME = 300; // 5 minutes in seconds

function PlayerCard({ player, time, isActive }: { player: Player, time: number, isActive: boolean }) {
  const progress = (time / GAME_TIME) * 100;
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

export function ChessRoom({ roomId }: { roomId: string }) {
  const { toast } = useToast();
  const [game, setGame] = useState(new Chess());
  const [fen, setFen] = useState(game.fen());
  const [user, setUser] = useState<Player | null>(null);
  const [opponent, setOpponent] = useState<Player>({ name: "Opponent", flair: "N/A" });
  const [timers, setTimers] = useState({ w: GAME_TIME, b: GAME_TIME });
  const [isGameOver, setIsGameOver] = useState(false);
  const [boardWidth, setBoardWidth] = useState(320);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");

  const boardTheme = {
    dark: { backgroundColor: 'hsl(var(--primary))' },
    light: { backgroundColor: 'hsl(var(--background))' },
  };
  
  // Client-side effects
  useEffect(() => {
    const storedUser = localStorage.getItem("linkchess_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    } else {
        setUser({ name: "Player 1", flair: "Beginner" })
    }

    function handleResize() {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        const size = Math.min(mainEl.clientWidth * 0.95, mainEl.clientHeight * 0.7, 700);
        setBoardWidth(size);
      }
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isGameOver) return;
    const timer = setInterval(() => {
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
  }, [fen, isGameOver, game, toast, user, opponent]);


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
    try {
      const result = game.move(move);
      if (result) {
        setFen(game.fen());
        if (game.isGameOver()) handleGameOver();
        return result;
      }
    } catch (e) { return null; }
    return null;
  }, [game, isGameOver, handleGameOver]);

  function onPieceDrop(sourceSquare: Square, targetSquare: Square) {
    const move = makeMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q',
    });
    return move !== null;
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link Copied!", description: "Game link is ready to be shared." });
  };
  
  const handleReset = () => {
    const newGame = new Chess();
    setGame(newGame);
    setFen(newGame.fen());
    setTimers({ w: GAME_TIME, b: GAME_TIME });
    setIsGameOver(false);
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

  const whitePlayer = user;
  const blackPlayer = opponent;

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
        <PlayerCard player={blackPlayer} time={timers.b} isActive={game.turn() === 'b'} />
        <div className="my-2 shadow-2xl rounded-lg overflow-hidden">
          <Chessboard
            position={fen}
            onPieceDrop={onPieceDrop}
            boardWidth={boardWidth}
            customDarkSquareStyle={boardTheme.dark}
            customLightSquareStyle={boardTheme.light}
            customBoardStyle={{ borderRadius: '0.8rem' }}
            arePremovesAllowed={true}
          />
        </div>
        <PlayerCard player={whitePlayer} time={timers.w} isActive={game.turn() === 'w'} />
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
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="actions">Actions</TabsTrigger>
              <TabsTrigger value="moves">Moves</TabsTrigger>
              <TabsTrigger value="chat">Chat</TabsTrigger>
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
                    <p className="font-semibold text-lg">{GAME_TIME/60} + 0</p>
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
          </Tabs>
        </Card>
      </aside>
    </div>
  );
}
