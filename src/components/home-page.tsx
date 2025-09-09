"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getProfileFlairAction } from "@/app/actions";
import { Loader2, Crown, Swords, LogIn } from "lucide-react";

const profileFormSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters.").max(20),
  description: z.string().min(10, "Please describe your experience.").max(500),
});

type UserProfile = z.infer<typeof profileFormSchema> & { flair: string };

export function HomePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [joinCode, setJoinCode] = useState("");

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      username: "",
      description: "",
    },
  });

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("linkchess_user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        setIsModalOpen(true);
      }
    } catch (error) {
      console.error("Could not access localStorage:", error);
      setIsModalOpen(true);
    }
    setIsLoading(false);
  }, []);

  const handleCreateGame = () => {
    const roomId = crypto.randomUUID();
    router.push(`/room/${roomId}`);
  };

  const handleJoinGame = () => {
    if (joinCode.trim()) {
      router.push(`/room/${joinCode.trim()}`);
    } else {
      toast({
        variant: "destructive",
        title: "Invalid Code",
        description: "Please enter a valid room code to join.",
      });
    }
  }

  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(values: z.infer<typeof profileFormSchema>) {
    setIsSubmitting(true);
    const result = await getProfileFlairAction(values.description);
    setIsSubmitting(false);
    
    if (result.error) {
      form.setError("description", { message: result.error });
      return;
    }

    if (result.flair) {
      const newUserProfile: UserProfile = { ...values, flair: result.flair };
      localStorage.setItem("linkchess_user", JSON.stringify(newUserProfile));
      setUser(newUserProfile);
      setIsModalOpen(false);
      toast({
        title: "Profile Created!",
        description: `Welcome, ${newUserProfile.username}! You've been assigned the "${newUserProfile.flair}" flair.`,
      });
    }
  }

  if (isLoading) {
    return <div className="flex h-screen w-screen items-center justify-center"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>;
  }
  
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Dialog open={isModalOpen}>
        <DialogContent className="sm:max-w-[425px]" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Welcome to LinkChess</DialogTitle>
            <DialogDescription>
              Create your profile to start playing. We'll use AI to assign you a flair based on your experience.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. ChessMaster123" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Chess Experience</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g. 'I've played casually with friends for a few years and know basic openings.' or 'I am a 1800-rated club player.'"
                        {...field}
                      />
                    </FormControl>
                     <FormDescription>
                        Our AI coach will assign you a flair based on this.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Profile
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <Card className="w-full max-w-md shadow-2xl bg-card">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center gap-2">
            <Crown className="h-8 w-8 text-primary" />
            <CardTitle className="text-4xl font-bold font-headline">LinkChess</CardTitle>
          </div>
          <CardDescription className="pt-2">
            {user ? `Welcome back, ${user.username} (${user.flair})!` : "The minimalist online chess platform."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleCreateGame} size="lg" className="w-full text-lg h-14 bg-accent hover:bg-accent/90 text-accent-foreground">
            <Swords className="mr-2 h-6 w-6" />
            Create New Game
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">
                Or
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Paste Room Code..." className="h-12 text-base" />
            <Button variant="secondary" size="lg" className="h-12" onClick={handleJoinGame}>
              <LogIn className="mr-2 h-5 w-5" />
              Join
            </Button>
          </div>
        </CardContent>
        <CardFooter>
            <p className="text-xs text-muted-foreground text-center w-full">
                Create a game and share the link to play with a friend.
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
