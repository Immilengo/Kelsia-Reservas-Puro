# ReservaJá — Sistema de Reserva de Salas e Equipamentos

Sistema simples em HTML, CSS e JavaScript puro (sem frameworks nem backend).
A persistência é feita no `localStorage` do navegador.

## Como usar

1. Abra o ficheiro `index.html` num navegador moderno (Chrome, Edge, Firefox).
2. Faça login com uma conta demo ou crie uma nova conta.

### Contas demo
- **Admin:** `admin@demo.com` / `admin123`
- **Usuário:** `user@demo.com` / `user123`

## Funcionalidades

### Usuário comum
- Ver salas e equipamentos disponíveis
- Fazer nova reserva com verificação de disponibilidade
- Ver minhas reservas ativas
- Ver histórico próprio
- Cancelar reservas próprias
- Receber notificações

### Administrador
- Todas as funções do usuário +
- Cadastrar, editar e excluir salas e equipamentos
- Ver todas as reservas do sistema
- Excluir qualquer reserva
- Ver lista de usuários cadastrados

## Dados iniciais
- 5 salas (Sala 1 a Sala 5)
- 5 equipamentos (Notebook, Projector, Câmara, Microfone, Tela)

## Reset
Para limpar todos os dados, abra o console do navegador e execute:
```js
localStorage.clear(); sessionStorage.clear(); location.reload();
```
