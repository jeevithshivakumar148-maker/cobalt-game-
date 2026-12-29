// Keyboard input manager with edge-triggered press/release tracking

const PREVENT_DEFAULT_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

class InputManager {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.anyKeyCallback = null;

    this._onKeyDown = (e) => {
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!this.down.has(e.code)) {
        this.pressed.add(e.code);
      }
      this.down.add(e.code);
      if (this.anyKeyCallback && !e.repeat) {
        this.anyKeyCallback(e.code);
      }
    };

    this._onKeyUp = (e) => {
      this.down.delete(e.code);
      this.released.add(e.code);
    };

    this._onBlur = () => {
      this.down.clear();
      this.pressed.clear();
      this.released.clear();
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  onAnyKey(cb) {
    this.anyKeyCallback = cb;
  }

  isDown(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  wasReleased(...codes) {
    return codes.some((c) => this.released.has(c));
  }

  get moveX() {
    const left = this.isDown("KeyA", "ArrowLeft") ? 1 : 0;
    const right = this.isDown("KeyD", "ArrowRight") ? 1 : 0;
    return right - left;
  }

  get crouch() {
    return this.isDown("KeyS", "ArrowDown");
  }

  get sprint() {
    return this.isDown("ShiftLeft", "ShiftRight");
  }

  get jumpPressed() {
    return this.wasPressed("Space", "KeyW", "ArrowUp");
  }

  get jumpHeld() {
    return this.isDown("Space", "KeyW", "ArrowUp");
  }

  get jumpReleased() {
    return this.wasReleased("Space", "KeyW", "ArrowUp");
  }

  get interactPressed() {
    return this.wasPressed("KeyE");
  }

  get respawnPressed() {
    return this.wasPressed("KeyR");
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }
}
