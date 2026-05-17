import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';

let io: Server;

export const initSocket = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: config.frontendUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as any;
      (socket as any).user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user;
    console.log(`🔌 Socket connected: ${user?.email} (${socket.id})`);

    // Admin joins admin room for live feed
    if (user?.role === 'admin' || user?.role === 'superadmin') {
      socket.join('admin-room');
      socket.emit('system:message', { message: 'Connected to admin live feed' });
    }

    // Employee joins their own room
    socket.join(`user:${user?.id}`);

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${user?.email}`);
    });

    // Ping/pong keep-alive
    socket.on('ping', () => socket.emit('pong', { timestamp: Date.now() }));
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
};
