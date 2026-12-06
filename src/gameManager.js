import { CrucibleGame } from './crucible.js';

/**
 * Coordinates the main animation loop and Crucible Autoclave lifecycle.
 */
export class GameManager {
  constructor(canvas, input, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.ui = ui;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'modal'
    this.game = null;
    this.lastTimestamp = 0;
    this._rafId = null;
  }

  start() {
    this.ui.showMenu();
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();
      this.input.endFrame();

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  startGame() {
    const playSound = (name) => this.ui.playSound(name);
    this.game = new CrucibleGame(this.canvas.width, this.canvas.height, playSound);
    this.game.startLevel(0);
    this.state = 'playing';
    this.input.resetState();
    this.ui.hideMenu();
    this.ui.hideModal();
    this.ui.playSound('click');
    this.ui.updateHUD(this.game.getHUDData());
  }

  restartCurrentLevel() {
    if (!this.game) return;
    this.game.restartLevel();
    this.state = 'playing';
    this.input.resetState();
    this.ui.hideModal();
    this.ui.playSound('click');
    this.ui.updateHUD(this.game.getHUDData());
  }

  togglePause() {
    if (!this.game) return;
    if (this.state === 'playing') {
      this.state = 'paused';
      this.input.resetState();
      this.ui.showModal({
        badge: 'PAUSED',
        badgeClass: 'pill-survival',
        title: 'Shift Paused',
        message: 'Autoclave controls are locked. Resume when ready.',
        primaryLabel: 'Resume',
        primaryClass: 'btn-amber',
        onPrimary: () => this.resume(),
        secondaryLabel: 'Title Screen',
        onSecondary: () => this.returnToMenu(),
      });
    } else if (this.state === 'paused') {
      this.resume();
    }
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.resetState();
    this.ui.hideModal();
  }

  returnToMenu() {
    this.state = 'menu';
    this.game = null;
    this.input.resetState();
    this.ui.showMenu();
    this.ui.playSound('click');
  }

  update(dt) {
    if (this.state === 'playing' || this.state === 'paused') {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.togglePause();
        return;
      }
    }

    if (this.state !== 'playing' || !this.game) return;

    const outcome = this.game.update(dt, this.input);
    this.ui.updateHUD(this.game.getHUDData());

    if (outcome) {
      this._handleOutcome(outcome);
    }
  }

  _handleOutcome(outcome) {
    this.state = 'modal';
    this.input.resetState();

    if (outcome.type === 'level_complete') {
      this.ui.playSound('chime');
      this.ui.showModal({
        badge: 'SHIFT CLEARED',
        badgeClass: 'pill-easy',
        title: outcome.title,
        message: outcome.message,
        stats: outcome.stats || [],
        primaryLabel: 'Next Shift',
        primaryClass: 'btn-amber',
        onPrimary: () => {
          this.game.nextLevel();
          this.state = 'playing';
          this.ui.hideModal();
          this.ui.updateHUD(this.game.getHUDData());
        },
        secondaryLabel: 'Title Screen',
        onSecondary: () => this.returnToMenu(),
      });
    } else if (outcome.type === 'victory') {
      this.ui.playSound('chime');
      this.ui.showModal({
        badge: 'ALL SHIFTS COMPLETE',
        badgeClass: 'pill-easy',
        title: outcome.title,
        message: outcome.message,
        stats: outcome.stats || [],
        primaryLabel: 'Play Again',
        primaryClass: 'btn-amber',
        onPrimary: () => this.startGame(),
        secondaryLabel: 'Title Screen',
        onSecondary: () => this.returnToMenu(),
      });
    } else if (outcome.type === 'game_over') {
      this.ui.showModal({
        badge: 'CHAMBER BREACH',
        badgeClass: 'pill-survival',
        title: outcome.title,
        message: outcome.message,
        stats: outcome.stats || [],
        primaryLabel: 'Retry Shift',
        primaryClass: 'btn-amber',
        onPrimary: () => this.restartCurrentLevel(),
        secondaryLabel: 'Title Screen',
        onSecondary: () => this.returnToMenu(),
      });
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.game) {
      this.game.render(ctx);
    } else {
      ctx.fillStyle = '#110e0c';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
