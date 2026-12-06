/**
 * Handles keyboard and mouse input scaled to the canvas logical resolution.
 */
export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.justPressed = new Set();

    this.mouse = {
      x: 0,
      y: 0,
      inside: false,
      justClicked: false,
      justRightClicked: false,
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseLeave = this._handleMouseLeave.bind(this);
    this._onContextMenu = (event) => event.preventDefault();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    canvas.addEventListener('mouseleave', this._onMouseLeave);
    canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  _handleKeyDown(event) {
    const code = event.code;
    const preventKeys = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
    ];
    if (preventKeys.includes(code)) {
      event.preventDefault();
    }
    if (!this.keysDown.has(code)) {
      this.justPressed.add(code);
    }
    this.keysDown.add(code);
  }

  _handleKeyUp(event) {
    this.keysDown.delete(event.code);
  }

  _updateMousePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouse.x = (event.clientX - rect.left) * scaleX;
    this.mouse.y = (event.clientY - rect.top) * scaleY;
    this.mouse.inside = true;
  }

  _handleMouseMove(event) {
    this._updateMousePosition(event);
  }

  _handleMouseDown(event) {
    this._updateMousePosition(event);
    if (event.button === 0) {
      this.mouse.justClicked = true;
    } else if (event.button === 2) {
      this.mouse.justRightClicked = true;
    }
  }

  _handleMouseLeave() {
    this.mouse.inside = false;
  }

  /**
   * Returns true while a key code is held down.
   * @param {string} code
   * @returns {boolean}
   */
  isDown(code) {
    return this.keysDown.has(code);
  }

  /**
   * Returns true only on the frame the key was pressed.
   * @param {string} code
   * @returns {boolean}
   */
  wasPressed(code) {
    return this.justPressed.has(code);
  }

  /**
   * Returns normalized 2D movement vector from WASD or Arrow keys.
   * @returns {{ x: number, y: number }}
   */
  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /**
   * Clears single-frame edge triggers at the end of a game tick.
   */
  endFrame() {
    this.justPressed.clear();
    this.mouse.justClicked = false;
    this.mouse.justRightClicked = false;
  }

  /**
   * Clears all held keys (useful when pausing or switching screens).
   */
  resetState() {
    this.keysDown.clear();
    this.endFrame();
  }
}
