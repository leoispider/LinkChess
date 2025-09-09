import { ChessRoom } from '@/components/chess-room';

export default function RoomPage({ params }: { params: { id: string } }) {
  return <ChessRoom roomId={params.id} />;
}
