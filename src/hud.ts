import { find } from './dom';

const HELP_SECONDS = 14;
const SPEECH_SECONDS = 3.5;

/** Oyun sırasındaki yazılar: nişangâhtaki ipucu, tuş yardımı ve konuşma balonu. */
export class Hud {
  private readonly prompt = find('#prompt');
  private readonly promptText = find('#prompt span');
  private readonly help = find('#help');
  private readonly views = [find('#view'), find('#view-button span')];
  private readonly speech = find('#speech');
  private helpTimer = 0;
  private speechTimer = 0;

  /** Yapılabilecek iş; `null` ise nişangâh sade kalır. */
  setPrompt(label: string | null): void {
    this.prompt.hidden = label === null;
    if (label !== null && this.promptText.textContent !== label) this.promptText.textContent = label;
    document.body.classList.toggle('aiming', label !== null);
  }

  setView(thirdPerson: boolean): void {
    for (const view of this.views) view.textContent = thirdPerson ? '3. şahıs' : 'POV';
  }

  setSeated(seated: boolean): void {
    document.body.classList.toggle('seated', seated);
    this.showHelp();
  }

  setCarrying(carrying: boolean): void {
    document.body.classList.toggle('carrying', carrying);
  }

  /** Tuşları bir süre gösterir; sonra geriye yalnızca H ipucu kalır. */
  showHelp(): void {
    this.help.classList.remove('folded');
    clearTimeout(this.helpTimer);
    this.helpTimer = window.setTimeout(() => this.help.classList.add('folded'), HELP_SECONDS * 1000);
  }

  toggleHelp(): void {
    if (this.help.classList.contains('folded')) this.showHelp();
    else this.help.classList.add('folded');
  }

  say(text: string): void {
    this.speech.textContent = text;
    this.speech.hidden = false;
    clearTimeout(this.speechTimer);
    this.speechTimer = window.setTimeout(() => (this.speech.hidden = true), SPEECH_SECONDS * 1000);
  }
}
