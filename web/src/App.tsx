import { useState, type FormEvent } from 'react';
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from '@livekit/components-react';
import '@livekit/components-styles';
import './App.css';

type CallSession = {
  token: string;
  roomName: string;
  participantName: string;
};

const livekitUrl = import.meta.env.VITE_LIVEKIT_URL as string | undefined;
const tokenServerUrl = import.meta.env.VITE_TOKEN_SERVER_URL as string | undefined;

export default function App() {
  const [participantName, setParticipantName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [session, setSession] = useState<CallSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = participantName.trim();
    const trimmedRoom = roomName.trim();

    if (!trimmedName || !trimmedRoom) {
      setError('Please enter both your name and a room name.');
      return;
    }

    if (!tokenServerUrl) {
      setError('Missing VITE_TOKEN_SERVER_URL. Copy web/.env.example to web/.env and set it.');
      return;
    }

    if (!livekitUrl) {
      setError('Missing VITE_LIVEKIT_URL. Copy web/.env.example to web/.env and set it.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${tokenServerUrl.replace(/\/$/, '')}/api/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomName: trimmedRoom,
          participantName: trimmedName,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };

      if (!response.ok || !data.token) {
        throw new Error(data.error || `Token request failed (${response.status})`);
      }

      setSession({
        token: data.token,
        roomName: trimmedRoom,
        participantName: trimmedName,
      });
    } catch (err) {
      const message =
        err instanceof TypeError
          ? 'Could not reach the token server. Is it running?'
          : err instanceof Error
            ? err.message
            : 'Failed to join call';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleLeave() {
    setSession(null);
    setError(null);
  }

  if (session) {
    return (
      <div className="call-screen" data-lk-theme="default">
        <header className="call-header">
          <div>
            <p className="eyebrow">In call</p>
            <h1>{session.roomName}</h1>
            <p className="subtitle">Joined as {session.participantName}</p>
          </div>
          <button type="button" className="leave-button" onClick={handleLeave}>
            Leave call
          </button>
        </header>

        <LiveKitRoom
          token={session.token}
          serverUrl={livekitUrl as string}
          connect={true}
          video={true}
          audio={true}
          onDisconnected={handleLeave}
          className="room"
        >
          <VideoConference />
          <RoomAudioRenderer />
        </LiveKitRoom>
      </div>
    );
  }

  return (
    <div className="join-screen">
      <form className="join-card" onSubmit={handleJoin}>
        <p className="eyebrow">LiveKit Video Call</p>
        <h1>Join a room</h1>
        <p className="subtitle">Enter a name and room to start or join a call.</p>

        <label htmlFor="participantName">Your name</label>
        <input
          id="participantName"
          name="participantName"
          type="text"
          autoComplete="name"
          placeholder="Alex"
          value={participantName}
          onChange={(e) => setParticipantName(e.target.value)}
          disabled={isLoading}
          required
        />

        <label htmlFor="roomName">Room name</label>
        <input
          id="roomName"
          name="roomName"
          type="text"
          autoComplete="off"
          placeholder="standup"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          disabled={isLoading}
          required
        />

        {error ? <p className="error" role="alert">{error}</p> : null}

        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Joining…' : 'Join Call'}
        </button>
      </form>
    </div>
  );
}
