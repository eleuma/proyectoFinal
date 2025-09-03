// services/socket.js
const socketIO = require('socket.io');
const messageService = require('./messageService');
const { getOllamaResponse } = require('./ollamaService');

function initializeSocket(server) {
  const io = socketIO(server);
  const connectedUsers = new Set();

  io.on('connection', (socket) => {
    console.log('🟢 Usuario conectado al chat');

    socket.on('join', (username) => {
      socket.username = username;
      connectedUsers.add(username);
      io.emit('usersOnline', Array.from(connectedUsers));
    });

    socket.on('typing', (username) => {
      socket.broadcast.emit('userTyping', username);
    });

    socket.on('stopTyping', () => {
      socket.broadcast.emit('userStoppedTyping');
    });

    socket.on('chatMessage', async ({ username, message }) => {
      try {
        // 1. Guardar mensaje del usuario
        const savedMessage = await messageService.createMessage(username, message);
        io.emit('message', savedMessage);

        // 2. Obtener respuesta de Ollama
        const iaReply = await getOllamaResponse(message);

        // 3. Guardar respuesta de IA
        const savedIAResponse = await messageService.createMessage('IA', iaReply);

        // 4. Enviar respuesta de IA a todos
        io.emit('message', savedIAResponse);
      } catch (error) {
        console.error('❌ Error al procesar el mensaje con IA:', error);
        socket.emit('error', 'Error al enviar mensaje o procesar IA');
      }
    });

    socket.on('disconnect', () => {
      if (socket.username) {
        connectedUsers.delete(socket.username);
        io.emit('usersOnline', Array.from(connectedUsers));
      }
      console.log('🔴 Usuario desconectado del chat');
    });
  });

  return io;
}

module.exports = initializeSocket;