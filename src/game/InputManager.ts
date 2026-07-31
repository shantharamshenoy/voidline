export function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable;
}

export class InputManager {
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<string>();
  private isModalOpen = (): boolean => false;
  private handleModalKeyDown = (_event: KeyboardEvent): void => {};

  constructor() {
    window.addEventListener('keydown', (event) => {
      if (isEditableTarget(event.target)) return;
      if (this.isModalOpen()) { this.handleModalKeyDown(event); return; }
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'p', 'r', 'm', 'enter', 'escape'].includes(key)) {
        event.preventDefault();
      }
      if (!this.keys.has(key)) {
        this.pressed.add(key);
      }
      this.keys.add(key);
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
  }

  public setModalHandlers(isOpen: () => boolean, handler: (event: KeyboardEvent) => void): void {
    this.isModalOpen = isOpen;
    this.handleModalKeyDown = handler;
  }

  public isDown(key: string): boolean {
    return this.keys.has(key.toLowerCase());
  }

  public consumePressed(key: string): boolean {
    const result = this.pressed.has(key.toLowerCase());
    if (result) this.pressed.delete(key.toLowerCase());
    return result;
  }
}
