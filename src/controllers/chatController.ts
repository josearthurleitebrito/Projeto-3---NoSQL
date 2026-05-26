import { Request, Response } from 'express';
import { redisClient } from '../config/redis';

// Tipagem para a Mensagem
export interface Message {
  chatId: string;
  msgId: string;
  usuario: string;
  texto: string;
  timestamp: string;
}

/**
 * CREATE: POST /mensagens
 * Insere a mensagem como um Hash no Redis e adiciona seu ID à lista do Chat correspondente.
 */
export const createMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chatId, msgId, usuario, texto } = req.body;

    // Validação básica dos dados obrigatórios
    if (!chatId || !msgId || !usuario || !texto) {
      res.status(400).json({ 
        error: 'Campos obrigatórios ausentes. Informe: chatId, msgId, usuario e texto.' 
      });
      return;
    }

    const messageKey = `mensagem:${msgId}`;
    const chatListKey = `chat:${chatId}`;

    // Verifica se a mensagem com esse ID já existe
    const exists = await redisClient.exists(messageKey);
    if (exists) {
      res.status(409).json({ 
        error: `Uma mensagem com o ID '${msgId}' já existe no sistema.` 
      });
      return;
    }

    const timestamp = Date.now().toString();

    // 1. Salva os dados no Hash do Redis
    await redisClient.hSet(messageKey, {
      chatId,
      msgId,
      usuario,
      texto,
      timestamp
    });

    // 2. Insere o ID da mensagem no final da List do Redis (rPush)
    await redisClient.rPush(chatListKey, msgId);

    // Retorna a mensagem criada
    const createdMessage: Message = {
      chatId,
      msgId,
      usuario,
      texto,
      timestamp
    };

    console.log(`[CREATE] Mensagem ${msgId} salva com sucesso no chat ${chatId}`);
    res.status(201).json(createdMessage);
  } catch (error) {
    console.error('Erro no CREATE:', error);
    res.status(500).json({ error: 'Erro interno ao salvar mensagem no Redis' });
  }
};

/**
 * READ: GET /mensagens/:chatId
 * Recupera os IDs de mensagens de uma lista e busca os detalhes de cada Hash correspondente.
 */
export const getMessagesByChatId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chatId } = req.params;

    if (!chatId) {
      res.status(400).json({ error: 'Parâmetro chatId é obrigatório.' });
      return;
    }

    const chatListKey = `chat:${chatId}`;

    // 1. Busca todos os IDs de mensagens ordenados na lista (do primeiro 0 ao último -1)
    const msgIds = await redisClient.lRange(chatListKey, 0, -1);

    if (msgIds.length === 0) {
      res.status(200).json([]);
      return;
    }

    // 2. Para cada ID, busca os dados da mensagem no respectivo Hash
    const messagesRaw = await Promise.all(
      msgIds.map(async (msgId) => {
        const hashData = await redisClient.hGetAll(`mensagem:${msgId}`);
        return hashData;
      })
    );

    // Filtra hashes vazios (caso alguma mensagem na lista tenha sido apagada do Hash)
    const messages = messagesRaw.filter((msg) => msg && Object.keys(msg).length > 0) as unknown as Message[];

    console.log(`[READ] Retornadas ${messages.length} mensagens para o chat ${chatId}`);
    res.status(200).json(messages);
  } catch (error) {
    console.error('Erro no READ:', error);
    res.status(500).json({ error: 'Erro interno ao recuperar histórico de mensagens' });
  }
};

/**
 * UPDATE: PUT /mensagens/:msgId
 * Atualiza o campo 'texto' de um Hash de mensagem existente no Redis.
 */
export const updateMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { msgId } = req.params;
    const { texto } = req.body;

    if (!msgId) {
      res.status(400).json({ error: 'Parâmetro msgId é obrigatório.' });
      return;
    }

    if (texto === undefined || texto === null || String(texto).trim() === '') {
      res.status(400).json({ error: 'O novo texto da mensagem não pode ser vazio.' });
      return;
    }

    const messageKey = `mensagem:${msgId}`;

    // Verifica se o Hash da mensagem existe no Redis
    const exists = await redisClient.exists(messageKey);
    if (!exists) {
      res.status(404).json({ error: `Mensagem com o ID '${msgId}' não encontrada.` });
      return;
    }

    // 1. Atualiza apenas o campo 'texto' no Hash existente
    await redisClient.hSet(messageKey, 'texto', texto);

    // 2. Busca o objeto completo atualizado para retornar na resposta
    const updatedMessage = await redisClient.hGetAll(messageKey);

    console.log(`[UPDATE] Mensagem ${msgId} atualizada com sucesso`);
    res.status(200).json(updatedMessage);
  } catch (error) {
    console.error('Erro no UPDATE:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar mensagem no Redis' });
  }
};

/**
 * DELETE: DELETE /mensagens/:chatId/:msgId
 * Remove o ID de mensagem da lista e exclui o Hash contendo os dados da mensagem.
 */
export const deleteMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chatId, msgId } = req.params;

    if (!chatId || !msgId) {
      res.status(400).json({ error: 'Parâmetros chatId e msgId são obrigatórios.' });
      return;
    }

    const messageKey = `mensagem:${msgId}`;
    const chatListKey = `chat:${chatId}`;

    // Verifica se a mensagem existe
    const exists = await redisClient.exists(messageKey);
    if (!exists) {
      res.status(404).json({ error: `Mensagem com o ID '${msgId}' não encontrada.` });
      return;
    }

    // 1. Remove o ID da mensagem da lista utilizando lRem (count = 0 remove todas as ocorrências deste valor)
    await redisClient.lRem(chatListKey, 0, msgId);

    // 2. Remove a mensagem (o Hash) do Redis
    await redisClient.del(messageKey);

    console.log(`[DELETE] Mensagem ${msgId} removida do chat ${chatId}`);
    res.status(200).json({ 
      success: true, 
      message: `Mensagem '${msgId}' removida com sucesso do chat '${chatId}'.` 
    });
  } catch (error) {
    console.error('Erro no DELETE:', error);
    res.status(500).json({ error: 'Erro interno ao deletar mensagem no Redis' });
  }
};
