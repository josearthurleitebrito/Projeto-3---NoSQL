FROM node:20-alpine

# Define o diretório de trabalho dentro do contêiner
WORKDIR /usr/src/app

# Copia os arquivos de definição do projeto
COPY package*.json tsconfig.json ./

# Instala todas as dependências do projeto
RUN npm install

# Copia o restante dos arquivos do projeto
COPY . .

# Expõe a porta 3000 utilizada pela API Express
EXPOSE 3000

# Comando para rodar a aplicação em modo de desenvolvimento com hot-reload (ts-node-dev)
CMD ["npm", "run", "dev"]
