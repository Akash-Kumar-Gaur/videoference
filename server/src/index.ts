import 'dotenv/config';
import cors from 'cors';
import express, { Request, Response } from 'express';
import { AccessToken } from 'livekit-server-sdk';

const app = express();
const port = Number(process.env.PORT) || 3001;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error(
    'Missing LIVEKIT_API_KEY or LIVEKIT_API_SECRET. Copy server/.env.example to server/.env and fill in your LiveKit Cloud credentials.',
  );
  process.exit(1);
}

app.use(
  cors({
    origin: frontendUrl,
  }),
);
app.use(express.json());

interface TokenRequestBody {
  roomName?: unknown;
  participantName?: unknown;
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/token', async (req: Request, res: Response) => {
  const { roomName, participantName } = req.body as TokenRequestBody;

  if (typeof roomName !== 'string' || roomName.trim() === '') {
    res.status(400).json({ error: 'roomName is required and must be a non-empty string' });
    return;
  }

  if (typeof participantName !== 'string' || participantName.trim() === '') {
    res.status(400).json({ error: 'participantName is required and must be a non-empty string' });
    return;
  }

  const trimmedRoom = roomName.trim();
  const trimmedName = participantName.trim();

  try {
    const at = new AccessToken(apiKey, apiSecret, {
      identity: trimmedName,
      name: trimmedName,
    });

    at.addGrant({
      roomJoin: true,
      room: trimmedRoom,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();
    res.json({ token });
  } catch (error) {
    console.error('Failed to create LiveKit token:', error);
    res.status(500).json({ error: 'Failed to create access token' });
  }
});

app.listen(port, () => {
  console.log(`Token server listening on port ${port}`);
  console.log(`CORS origin: ${frontendUrl}`);
});
