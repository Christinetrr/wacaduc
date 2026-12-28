const board = document.getElementById("leaderboard");
const rows = board.querySelector("ol");

// Each player is { name, wins, you }, with the most wins first
export function showLeaderboard(players) {
  rows.replaceChildren(...players.map(createRow));
  board.hidden = false;
}

export function hideLeaderboard() {
  board.hidden = true;
}

function createRow({ name, wins, you }) {
  const row = document.createElement("li"),
    nameText = document.createElement("span"),
    winsText = document.createElement("span");
  nameText.textContent = you ? `${name} (you)` : name;
  winsText.textContent = wins === 1 ? "1 win" : `${wins} wins`;
  row.classList.toggle("you", you);
  row.append(nameText, winsText);
  return row;
}
