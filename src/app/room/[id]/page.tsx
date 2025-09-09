import { ChessRoom } from '@/components/chess-room';

export default function RoomPage({ params, searchParams }: { params: { id: string }, searchParams: { [key: string]: string | string[] | undefined } }) {
  const timeW = parseInt(searchParams?.timeW as string) || 300;
  const timeB = parseInt(searchParams?.timeB as string) || 300;
  const boardTheme = searchParams?.boardTheme as string || 'default';

  return <ChessRoom roomId={params.id} timeW={timeW} timeB={timeB} boardTheme={boardTheme} />;
}
