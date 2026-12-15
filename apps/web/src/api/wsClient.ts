import type { WsClientMessage, WsServerEvent } from '@ayayogi/shared';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';

interface RealtimeClientOptions {
  subscription: WsClientMessage;
  onEvent: (event: WsServerEvent) => void;
  onStateChange?: (state: ConnectionState) => void;
  onReconnect?: () => void;
}

function resolveWsUrl(): string {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export class RealtimeClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private hasConnectedOnce = false;

  constructor(private readonly options: RealtimeClientOptions) {}

  start(): void {
    this.closedByUser = false;
    this.connect();
  }

  stop(): void {
    this.closedByUser = true;
    this.clearTimers();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.options.onStateChange?.('disconnected');
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private connect(): void {
    if (this.closedByUser) {
      return;
    }

    this.options.onStateChange?.('connecting');
    const socket = new WebSocket(resolveWsUrl());
    this.ws = socket;

    socket.onopen = () => {
      if (this.closedByUser || this.ws !== socket) {
        socket.close();
        return;
      }

      const wasReconnect = this.hasConnectedOnce;
      this.hasConnectedOnce = true;
      this.reconnectAttempt = 0;
      this.options.onStateChange?.('connected');
      socket.send(JSON.stringify(this.options.subscription));

      this.heartbeatTimer = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'ping' } satisfies WsClientMessage));
        }
      }, 25_000);

      if (wasReconnect) {
        this.options.onReconnect?.();
      }
    };

    socket.onmessage = (msg) => {
      try {
        const event = JSON.parse(String(msg.data)) as WsServerEvent;
        this.options.onEvent(event);
      } catch {
        // Ignore malformed server payloads
      }
    };

    socket.onclose = () => {
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.ws === socket) {
        this.ws = null;
      }
      if (this.closedByUser) {
        return;
      }

      this.options.onStateChange?.('disconnected');
      const delayMs = Math.min(10_000, 1_000 * 2 ** this.reconnectAttempt);
      this.reconnectAttempt += 1;
      this.reconnectTimer = window.setTimeout(() => {
        this.connect();
      }, delayMs);
    };

    socket.onerror = () => {
      // onclose handles reconnect backoff
    };
  }
}
