const socket = io();
let mode = 'create';
let roomId = '';
let mySymbol = '';
let game;
//game logic
const $ = (selector) => document.querySelector(selector);
const board = $('#board');

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2600);
}
//render
function render(nextGame) {
  game = nextGame;
  $('#room-id').textContent = game.roomId;
  $('#player-x-name').textContent = game.players.find((player) => player.symbol === 'X')?.name || 'Player 1';
  $('#player-o-name').textContent = game.players.find((player) => player.symbol === 'O')?.name || 'Waiting';
  $('#room-status').textContent = game.status === 'waiting' ? 'Waiting for an opponent' : game.status === 'finished' ? 'Match complete' : 'Live match';
  $('#turn-message').textContent = game.status === 'playing' ? `${game.currentTurn}'s turn` : game.status === 'waiting' ? 'Waiting...' : 'Final board';
  board.replaceChildren(...game.board.map((value, index) => {
    const cell = document.createElement('button');
    cell.className = `cell ${value === 'O' ? 'o' : ''} ${game.winningLine.includes(index) ? 'win' : ''}`;
    cell.textContent = value || '';
    cell.disabled = Boolean(value) || game.status !== 'playing' || game.currentTurn !== mySymbol;
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', value ? `${value} at square ${index + 1}` : `Empty square ${index + 1}`);
    cell.addEventListener('click', () => socket.emit('make_move', { roomId, index }, handleResponse));
    return cell;
  }));

  const message = game.winner === 'draw' ? 'A perfectly even match.' : game.winner ? `${game.winner === mySymbol ? 'You win' : 'Your opponent wins'}!` : game.status === 'waiting' ? 'Share the room code to invite someone.' : game.currentTurn === mySymbol ? 'Your move.' : 'Their move.';
  $('#game-message').textContent = message;
  $('#restart').classList.toggle('hidden', game.status !== 'finished');
}
//handleresponse
function handleResponse(response = {}) {
  if (response.error) showToast(response.error);
}

$('.tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('.tab');
  if (!tab) return;
  mode = tab.dataset.mode;
  document.querySelectorAll('.tab').forEach((item) => item.classList.toggle('active', item === tab));
  $('#room-code-wrap').classList.toggle('hidden', mode === 'create');
  $('#form-label').textContent = mode === 'create' ? 'Create a room' : 'Join the room';
  $('#room-code').required = mode === 'join';
  $('#lobby-error').textContent = '';
});

$('#room-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const payload = { name: $('#player-name').value };
  const eventName = mode === 'create' ? 'create_room' : 'join_room';
  if (mode === 'join') payload.roomId = $('#room-code').value;
  socket.emit(eventName, payload, (response) => {
    if (response.error) return $('#lobby-error').textContent = response.error;
    roomId = response.game.roomId;
    mySymbol = response.player;
    $('#lobby').classList.add('hidden');
    $('#game').classList.remove('hidden');
    render(response.game);
  });
});

$('#copy-room').addEventListener('click', async () => {
  await navigator.clipboard.writeText(roomId);
  showToast('Room code copied');
});

$('#restart').addEventListener('click', () => socket.emit('restart_game', { roomId }, handleResponse));
socket.on('game_updated', render);
socket.on('connect_error', () => showToast('Could not connect to the game server.'));
