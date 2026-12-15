# Cordon

Software anti-assassinato de uso defensivo. A ideia é escolher um local, montar o entorno em 3D e calcular de onde alguém conseguiria ver a entrada e a saída de uma pessoa protegida, em que horário e com quais contramedidas isso diminui.

Projeto em construção. Por enquanto o repositório tem só o motor de cálculo.

## O que é o motor

O motor fica em `packages/engine`, em TypeScript puro, sem DOM. Ele roda no navegador, em Web Worker e em Node.

- posição do sol e claridade ao longo do dia
- grade espacial de oclusores e teste de linha de visada
- mundo montado a partir de prédios e ruas do OpenStreetMap
- rota de chegada e saída seguindo a rua mais próxima
- pontuação de exposição por ponto, por horário e por rota
- contramedidas (painéis, marquise e caminhão) como volumes que bloqueiam raios

O motor calcula visibilidade e mitigação. Não existe nenhum parâmetro de arma, vento ou projétil no código, e um teste garante isso.

## Como rodar os testes

Precisa de Node 22 ou mais novo.

```
npm install
npm test
npm run typecheck
```

## Licença

MIT.
