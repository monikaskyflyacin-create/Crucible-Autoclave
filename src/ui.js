/**
 * Manages DOM overlays, HUD updates, modals, and sound effects.
 */
export class UIController {
  constructor() {
    this.menuScreen = document.getElementById('menuScreen');
    this.hudBar = document.getElementById('hudBar');
    this.hudGameTitle = document.getElementById('hudGameTitle');
    this.hudLevelBadge = document.getElementById('hudLevelBadge');
    this.hudStats = document.getElementById('hudStats');
    this.controlsHint = document.getElementById('controlsHint');

    this.modalOverlay = document.getElementById('modalOverlay');
    this.modalBadge = document.getElementById('modalBadge');
    this.modalTitle = document.getElementById('modalTitle');
    this.modalMessage = document.getElementById('modalMessage');
    this.modalStats = document.getElementById('modalStats');
    this.modalPrimaryBtn = document.getElementById('modalPrimaryBtn');
    this.modalSecondaryBtn = document.getElementById('modalSecondaryBtn');

    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.soundEnabled = true;

    this._primaryHandler = null;
    this._secondaryHandler = null;

    this.sounds = {
      click: new Audio('assets/audio/click.wav'),
      vent: new Audio('assets/audio/vent.wav'),
      chime: new Audio('assets/audio/chime.wav'),
    };
    Object.values(this.sounds).forEach((audio) => {
      audio.volume = 0.35;
    });

    this.modalPrimaryBtn.addEventListener('click', () => {
      if (this._primaryHandler) this._primaryHandler();
    });
    this.modalSecondaryBtn.addEventListener('click', () => {
      if (this._secondaryHandler) this._secondaryHandler();
    });
  }

  showMenu() {
    this.menuScreen.classList.remove('hidden');
    this.hudBar.classList.add('hidden');
    this.hideModal();
    this.controlsHint.innerHTML =
      'Select a game module above to begin. Press <strong>P</strong> or <strong>Esc</strong> during gameplay to pause.';
  }

  hideMenu() {
    this.menuScreen.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
  }

  /**
   * Updates the top HUD strip and bottom control hints.
   * @param {{ gameTitle: string, levelLabel: string, stats: Array<{label: string, value: string}>, hint: string }} data
   */
  updateHUD(data) {
    this.hudGameTitle.textContent = data.gameTitle;
    this.hudLevelBadge.textContent = data.levelLabel;

    this.hudStats.innerHTML = '';
    for (const stat of data.stats) {
      const chip = document.createElement('span');
      chip.className = 'stat-chip';
      chip.innerHTML = `${stat.label}: <strong>${stat.value}</strong>`;
      this.hudStats.appendChild(chip);
    }

    if (data.hint) {
      this.controlsHint.textContent = data.hint;
    }
  }

  /**
   * Displays a modal dialog for pause, win, or loss states.
   */
  showModal({
    badge = 'STATUS',
    badgeClass = 'pill-logic',
    title,
    message,
    stats = [],
    primaryLabel = 'Continue',
    primaryClass = 'btn-amber',
    onPrimary,
    secondaryLabel = 'Main Menu',
    onSecondary,
  }) {
    this.modalBadge.className = `pill ${badgeClass}`;
    this.modalBadge.textContent = badge;
    this.modalTitle.textContent = title;
    this.modalMessage.textContent = message;

    this.modalStats.innerHTML = '';
    for (const item of stats) {
      const chip = document.createElement('span');
      chip.className = 'stat-chip';
      chip.innerHTML = `${item.label}: <strong>${item.value}</strong>`;
      this.modalStats.appendChild(chip);
    }

    this.modalPrimaryBtn.textContent = primaryLabel;
    this.modalPrimaryBtn.className = `btn ${primaryClass}`;
    this.modalSecondaryBtn.textContent = secondaryLabel;

    this._primaryHandler = onPrimary || null;
    this._secondaryHandler = onSecondary || null;

    this.modalOverlay.classList.remove('hidden');
  }

  hideModal() {
    this.modalOverlay.classList.add('hidden');
    this._primaryHandler = null;
    this._secondaryHandler = null;
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this.soundToggleBtn.textContent = `Sound: ${this.soundEnabled ? 'ON' : 'OFF'}`;
    return this.soundEnabled;
  }

  playSound(name) {
    if (!this.soundEnabled) return;
    const sound = this.sounds[name];
    if (!sound) return;
    try {
      sound.currentTime = 0;
      const promise = sound.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Ignore audio playback errors when browser blocks autoplay before interaction.
    }
  }
}
