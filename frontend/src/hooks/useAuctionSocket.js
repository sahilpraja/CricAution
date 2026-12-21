import { useEffect, useRef, useState, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const getWsEndpoint = () => {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && apiBase.startsWith('http')) {
    return apiBase.replace(/\/api\/?$/, '/ws');
  }
  return '/ws';
};

export const useAuctionSocket = (leagueId, onStateUpdate, onTimerTick) => {
  const [connected, setConnected] = useState(false);
  const clientRef = useRef(null);

  useEffect(() => {
    if (!leagueId) return;

    // Use SockJS fallback or native WebSockets
    const socketFactory = () => new SockJS(getWsEndpoint());

    const client = new Client({
      webSocketFactory: socketFactory,
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        setConnected(true);

        // Subscribe to full auction state broadcasts
        client.subscribe(`/topic/league/${leagueId}/auction`, (message) => {
          try {
            const payload = JSON.parse(message.body);
            if (payload && payload.state && onStateUpdate) {
              onStateUpdate(payload.state, payload.eventType, payload.message);
            }
          } catch (e) {
            console.error('Failed to parse auction state message', e);
          }
        });

        // Subscribe to high-frequency timer ticks
        client.subscribe(`/topic/league/${leagueId}/auction/tick`, (message) => {
          try {
            const payload = JSON.parse(message.body);
            if (payload && payload.secondsRemaining !== undefined && onTimerTick) {
              onTimerTick(payload.secondsRemaining, payload.eventType);
            }
          } catch (e) {
            console.error('Failed to parse timer tick message', e);
          }
        });
      },
      onDisconnect: () => {
        setConnected(false);
      },
      onStompError: (frame) => {
        console.error('STOMP protocol error', frame);
      },
    });

    client.activate();
    clientRef.current = client;

    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [leagueId, onStateUpdate, onTimerTick]);

  return { connected };
};
