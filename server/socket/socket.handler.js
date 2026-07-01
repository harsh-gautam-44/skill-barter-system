const jwt = require('jsonwebtoken');
const Message = require('../models/Message.model');

const parseUserIdFromToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    return decoded.id;
  } catch {
    return null;
  }
};

module.exports = (io) => {
  const onlineUsers = new Map();
  const Match = require('../models/Match.model');

  io.on('connection', (socket) => {
    const userId = parseUserIdFromToken(
      socket.handshake.auth?.token
    );

    socket.on('join_match', async ({ matchId }) => {
      socket.join(matchId);
      
      // Mark messages as read for this user
      if (userId) {
        try {
          const match = await Match.findById(matchId);
          if (match) {
            const isRequester = match.requester.toString() === userId;
            
            // Update lastRead timestamp to NOW
            if (isRequester) {
              match.lastReadByRequester = new Date();
            } else {
              match.lastReadByReceiver = new Date();
            }
            
            await match.save();
            
            // Notify all clients in the match that read status changed
            io.to(matchId).emit('match_read_updated', { 
              matchId, 
              userId,
              timestamp: new Date()
            });
          }
        } catch (error) {
          console.error('Error marking match as read:', error);
        }
      }
    });

    socket.on('user_online', ({ userId }) => {
      onlineUsers.set(userId, socket.id);
      io.emit('presence_update', { userId, online: true });
    });

    socket.on('send_message', async ({ matchId, content, fileUrl, fileType }) => {
      if (!userId) return;
      const message = await Message.create({
        match: matchId,
        sender: userId,
        content,
        fileUrl,
        fileType: fileUrl ? fileType : undefined,
        type: fileUrl ? 'file' : 'text',
      });
      const populated = await message.populate('sender', 'name profilePicture');
      
      // Update lastRead for users currently viewing this chat
      try {
        const match = await Match.findById(matchId);
        if (match) {
          // Get all sockets currently in this room
          const socketsInRoom = await io.in(matchId).fetchSockets();
          const viewersToUpdate = [];
          
          // Find users in room (excluding the sender)
          for (const sock of socketsInRoom) {
            const viewerUserId = parseUserIdFromToken(sock.handshake.auth?.token);
            if (viewerUserId && viewerUserId !== userId) {
              viewersToUpdate.push(viewerUserId);
            }
          }
          
          // Update lastRead for each viewer
          if (viewersToUpdate.length > 0) {
            for (const viewerId of viewersToUpdate) {
              const isRequester = match.requester.toString() === viewerId;
              if (isRequester) {
                match.lastReadByRequester = new Date();
              } else {
                match.lastReadByReceiver = new Date();
              }
            }
            
            await match.save();
            
            // Notify viewers that their read status was updated
            for (const viewerId of viewersToUpdate) {
              io.to(matchId).emit('match_read_updated', { 
                matchId, 
                userId: viewerId,
                timestamp: new Date()
              });
            }
          }
        }
      } catch (error) {
        console.error('Error updating lastRead for active viewers:', error);
      }
      
      io.to(matchId).emit('new_message', { message: populated });
    });

    socket.on('typing_start', ({ matchId }) => {
      socket.to(matchId).emit('user_typing', { userId });
    });

    socket.on('typing_stop', ({ matchId }) => {
      socket.to(matchId).emit('user_stopped_typing', { userId });
    });

    socket.on('mark_read', async ({ matchId, messageId }) => {
      await Message.findByIdAndUpdate(messageId, {
        $addToSet: { readBy: userId },
      });
      io.to(matchId).emit('message_read', { messageId, readBy: userId });
    });

    socket.on('broadcast_message', async ({ matchId, message }) => {
      // Broadcast an already-created message to other users in the room
      // This is used for file uploads where the message is created via REST API
      // and we just need to notify other users without creating a duplicate
      
      // Update lastRead for users currently viewing this chat
      try {
        const match = await Match.findById(matchId);
        if (match && message?.sender) {
          // Get all sockets currently in this room
          const socketsInRoom = await io.in(matchId).fetchSockets();
          const viewersToUpdate = [];
          
          // Find users in room (excluding the message sender)
          const senderId = typeof message.sender === 'object' ? message.sender._id.toString() : message.sender.toString();
          
          for (const sock of socketsInRoom) {
            const viewerUserId = parseUserIdFromToken(sock.handshake.auth?.token);
            if (viewerUserId && viewerUserId !== senderId) {
              viewersToUpdate.push(viewerUserId);
            }
          }
          
          // Update lastRead for each viewer
          if (viewersToUpdate.length > 0) {
            for (const viewerId of viewersToUpdate) {
              const isRequester = match.requester.toString() === viewerId;
              if (isRequester) {
                match.lastReadByRequester = new Date();
              } else {
                match.lastReadByReceiver = new Date();
              }
            }
            
            await match.save();
            
            // Notify viewers that their read status was updated
            for (const viewerId of viewersToUpdate) {
              io.to(matchId).emit('match_read_updated', { 
                matchId, 
                userId: viewerId,
                timestamp: new Date()
              });
            }
          }
        }
      } catch (error) {
        console.error('Error updating lastRead for active viewers (broadcast):', error);
      }
      
      io.to(matchId).emit('new_message', { message });
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('presence_update', { userId, online: false });
    });
  });
};