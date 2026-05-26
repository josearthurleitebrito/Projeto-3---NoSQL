import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Cria a instância do cliente Redis
export const redisClient = createClient({
  url: redisUrl
});

// Registra eventos de conexão
redisClient.on('error', (err) => {
  console.error('Erro no cliente Redis:', err);
});

redisClient.on('connect', () => {
  console.log(`Conectando ao Redis no endereço: ${redisUrl}`);
});

redisClient.on('ready', () => {
  console.log('Cliente Redis pronto e conectado!');
});

// Função para iniciar a conexão com o Redis
export const connectRedis = async (): Promise<void> => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
  } catch (error) {
    console.error('Falha crítica ao conectar no Redis:', error);
    process.exit(1); // Encerra o processo caso não consiga conectar ao Redis
  }
};
