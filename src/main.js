import { InputHandler } from './input.js';
import { UIController } from './ui.js';
import { GameManager } from './gameManager.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  const input = new InputHandler(canvas);
  const ui = new UIController();
  const manager = new GameManager(canvas, input, ui);

  document.getElementById('startGameBtn').addEventListener('click', () => {
    manager.startGame();
  });

  document.getElementById('restartBtn').addEventListener('click', () => {
    manager.restartCurrentLevel();
  });

  document.getElementById('pauseBtn').addEventListener('click', () => {
    manager.togglePause();
  });

  document.getElementById('menuBtn').addEventListener('click', () => {
    manager.returnToMenu();
  });

  document.getElementById('soundToggleBtn').addEventListener('click', () => {
    ui.toggleSound();
  });

  manager.start();
});
