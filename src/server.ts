import express from 'express';
import { connectRedis } from './config/redis';
import {
  createMessage,
  getMessagesByChatId,
  updateMessage,
  deleteMessage
} from './controllers/chatController';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware para realizar o parse do corpo das requisições como JSON
app.use(express.json());

// Definição das rotas do CRUD de Mensagens
app.post('/mensagens', createMessage);
app.get('/mensagens/:chatId', getMessagesByChatId);
app.put('/mensagens/:msgId', updateMessage);
app.delete('/mensagens/:chatId/:msgId', deleteMessage);

// Rota opcional para Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'API do Chat em Tempo Real Unifor está saudável.' 
  });
});

// Tratamento de rotas inexistentes
app.use((req, res) => {
  res.status(404).json({ error: `Rota '${req.originalUrl}' não encontrada.` });
});

// Inicialização do Servidor
const startServer = async () => {
  console.log('Iniciando o servidor da API de Chat...');
  
  // Garante a conexão com o Redis antes de escutar requisições
  await connectRedis();

  app.listen(PORT, () => {
    console.log(`[SERVER] API escutando com sucesso na porta ${PORT}`);
  });
};

startServer();
