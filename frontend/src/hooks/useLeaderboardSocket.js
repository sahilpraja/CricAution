import { useEffect, useRef, useState } from 'react';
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

export const useLeaderboardSocket = (leagueId, onLeaderboardUpdate) => {
  const [connected, setConnected] = useState(false);
  const clientRef = useRef(null);

  useEffect(() => {
    if (!leagueId) return;

    const socketFactory = () => new SockJS(getWsEndpoint());

    const client = new Client({
      webSocketFactory: socketFactory,
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        setConnected(true);

        const handleMessage = (message) => {
          try {
            const data = JSON.parse(message.body);
            if (data && onLeaderboardUpdate) {
              onLeaderboardUpdate(data);
            }
          } catch (e) {
            console.error('Failed to parse leaderboard socket message', e);
          }
        };

        client.subscribe(`/topic/league/${leagueId}/leaderboard`, handleMessage);
        client.subscribe(`/topic/leagues/${leagueId}/leaderboard`, handleMessage);
      },
      onDisconnect: () => {
        setConnected(false);
      },
      onStompError: (frame) => {
        console.error('STOMP protocol error on leaderboard', frame);
      },
    });

    client.activate();
    clientRef.current = client;

    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [leagueId, onLeaderboardUpdate]);

  return { connected };
};
