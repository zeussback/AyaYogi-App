import type { WebSocket } from 'ws';
import {
  ERROR_CODES,
  wsClientMessageSchema,
  type MenuItemDto,
  type OrderDto,
  type SessionCloseReason,
  type StaffRole,
  type TablePublic,
  type WsServerEvent,
} from '@ayayogi/shared';
import type { SessionRepository } from '../repositories/sessionRepo.js';
import type { StaffRepository } from '../repositories/staffRepo.js';

export type VerifyJwtFn = (token: string) => { sub: string; role: StaffRole };

export class WsHub {
  private readonly publicSockets = new Set<WebSocket>();
  private readonly sessionSockets = new Map<string, Set<WebSocket>>();
  private readonly staffSockets = new Set<WebSocket>();
  private readonly socketSessionIds = new Map<WebSocket, Set<string>>();

  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly staffRepo: StaffRepository,
    private readonly verifyJwt: VerifyJwtFn,
  ) {}

  handleConnection(socket: WebSocket): void {
    socket.on('message', (raw) => {
      this.handleMessage(socket, String(raw));
    });

    socket.on('close', () => {
      this.removeSocket(socket);
    });

    socket.on('error', () => {
      this.removeSocket(socket);
    });
  }

  private removeSocket(socket: WebSocket): void {
    this.publicSockets.delete(socket);
    this.staffSockets.delete(socket);

    const sessionIds = this.socketSessionIds.get(socket);
    if (sessionIds) {
      for (const sessionId of sessionIds) {
        const set = this.sessionSockets.get(sessionId);
        if (set) {
          set.delete(socket);
          if (set.size === 0) {
            this.sessionSockets.delete(sessionId);
          }
        }
      }
      this.socketSessionIds.delete(socket);
    }
  }

  private handleMessage(socket: WebSocket, rawText: string): void {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      this.send(socket, {
        type: 'error',
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Geçersiz JSON mesajı.',
      });
      return;
    }

    const parsed = wsClientMessageSchema.safeParse(parsedJson);
    if (!parsed.success) {
      this.send(socket, {
        type: 'error',
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Geçersiz WebSocket mesaj biçimi.',
      });
      return;
    }

    const msg = parsed.data;

    switch (msg.type) {
      case 'ping':
        this.send(socket, { type: 'pong' });
        return;

      case 'subscribe:public':
        this.publicSockets.add(socket);
        this.send(socket, { type: 'subscribed', channel: 'public' });
        return;

      case 'subscribe:session': {
        const session = this.sessionRepo.findSessionByToken(msg.sessionToken);
        if (!session) {
          this.send(socket, {
            type: 'error',
            code: ERROR_CODES.SESSION_INVALID,
            message: 'Geçersiz masa oturumu.',
          });
          return;
        }
        if (session.status !== 'active') {
          this.send(socket, {
            type: 'error',
            code: ERROR_CODES.SESSION_CLOSED,
            message: 'Bu masa oturumu kapatılmıştır.',
          });
          return;
        }

        this.publicSockets.add(socket);
        let sessionSet = this.sessionSockets.get(session.id);
        if (!sessionSet) {
          sessionSet = new Set<WebSocket>();
          this.sessionSockets.set(session.id, sessionSet);
        }
        sessionSet.add(socket);

        let socketSessions = this.socketSessionIds.get(socket);
        if (!socketSessions) {
          socketSessions = new Set<string>();
          this.socketSessionIds.set(socket, socketSessions);
        }
        socketSessions.add(session.id);

        this.send(socket, { type: 'subscribed', channel: 'session' });
        return;
      }

      case 'subscribe:staff': {
        let payload: { sub: string; role: StaffRole };
        try {
          payload = this.verifyJwt(msg.token);
        } catch {
          this.send(socket, {
            type: 'error',
            code: ERROR_CODES.UNAUTHORIZED,
            message: 'Personel token geçersiz.',
          });
          return;
        }

        const staff = this.staffRepo.findActiveById(payload.sub);
        if (!staff) {
          this.send(socket, {
            type: 'error',
            code: ERROR_CODES.UNAUTHORIZED,
            message: 'Personel hesabı bulunamadı veya pasif.',
          });
          return;
        }

        this.staffSockets.add(socket);
        this.send(socket, { type: 'subscribed', channel: 'staff' });
      }
    }
  }

  private send(socket: WebSocket, event: WsServerEvent): void {
    if (socket.readyState === 1) {
      socket.send(JSON.stringify(event));
    }
  }

  private broadcastToTargets(targets: Iterable<WebSocket>, event: WsServerEvent): void {
    const payload = JSON.stringify(event);
    const deduped = new Set<WebSocket>(targets);
    for (const socket of deduped) {
      if (socket.readyState === 1) {
        socket.send(payload);
      }
    }
  }

  broadcastTablesUpdated(tables: TablePublic[]): void {
    this.broadcastToTargets([...this.publicSockets, ...this.staffSockets], {
      type: 'tables:updated',
      tables,
    });
  }

  broadcastMenuUpdated(item: MenuItemDto): void {
    this.broadcastToTargets([...this.publicSockets, ...this.staffSockets], {
      type: 'menu:updated',
      item,
    });
  }

  broadcastOrderCreated(order: OrderDto): void {
    const sessionTargets = this.sessionSockets.get(order.sessionId) ?? [];
    this.broadcastToTargets([...sessionTargets, ...this.staffSockets], {
      type: 'order:created',
      order,
    });
  }

  broadcastOrderUpdated(order: OrderDto): void {
    const sessionTargets = this.sessionSockets.get(order.sessionId) ?? [];
    this.broadcastToTargets([...sessionTargets, ...this.staffSockets], {
      type: 'order:updated',
      order,
    });
  }

  broadcastSessionClosed(
    sessionId: string,
    tableId: string,
    reason: SessionCloseReason,
  ): void {
    const sessionTargets = this.sessionSockets.get(sessionId);
    if (!sessionTargets) {
      return;
    }

    this.broadcastToTargets(sessionTargets, {
      type: 'session:closed',
      sessionId,
      tableId,
      reason,
    });

    for (const socket of sessionTargets) {
      this.socketSessionIds.get(socket)?.delete(sessionId);
    }
    this.sessionSockets.delete(sessionId);
  }

  closeAll(): void {
    const allSockets = new Set<WebSocket>([
      ...this.publicSockets,
      ...this.staffSockets,
      ...Array.from(this.sessionSockets.values()).flatMap((set) => Array.from(set)),
    ]);

    for (const socket of allSockets) {
      try {
        socket.terminate();
      } catch {
        // Ignore close errors during shutdown
      }
    }

    this.publicSockets.clear();
    this.staffSockets.clear();
    this.sessionSockets.clear();
    this.socketSessionIds.clear();
  }
}
