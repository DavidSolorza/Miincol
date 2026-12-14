import { Component, ChangeDetectionStrategy, output, signal } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { type NoteCategory, type NoteVisibility, NOTE_CATEGORIES } from '../../domain/notes.types';

export interface NoteDraftPayload {
  title: string;
  content: string;
  category: NoteCategory;
  visibility: NoteVisibility;
  isPinned: boolean;
}

const VISIBILITY_OPTIONS: { id: NoteVisibility; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'team', label: 'Solo Equipo' },
  { id: 'admin', label: 'Solo Admin' },
];

@Component({
  selector: 'app-note-editor-form',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="handleSubmit($event)" class="p-3.5 sm:p-4 rounded-xl bg-stone-50/80 border border-stone-200/90 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-stone-800">Nueva Nota / Idea de Campo</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          type="text"
          placeholder="Título o asunto de la idea..."
          [value]="title()"
          (input)="title.set($any($event.target).value)"
          required
          class="sm:col-span-2 px-3 py-1.5 rounded-lg text-xs border border-stone-200 bg-white focus:outline-hidden focus:border-stone-400 focus:ring-1 focus:ring-stone-300"
        />

        <select
          [value]="category()"
          (change)="category.set($any($event.target).value)"
          class="px-2.5 py-1.5 rounded-lg text-xs border border-stone-200 bg-white focus:outline-hidden focus:border-stone-400 font-medium cursor-pointer"
        >
          @for (cat of categoryKeys; track cat) {
            <option [value]="cat">{{ categories[cat].label }}</option>
          }
        </select>
      </div>

      <textarea
        placeholder="Escribe aquí los detalles de la idea, apunte de reunión o motivo de oración..."
        [value]="content()"
        (input)="content.set($any($event.target).value)"
        rows="2"
        required
        class="w-full px-3 py-2 rounded-lg text-xs border border-stone-200 bg-white focus:outline-hidden focus:border-stone-400 focus:ring-1 focus:ring-stone-300 resize-none"
      ></textarea>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[10.5px] font-bold text-stone-500">Visible para:</span>
          @for (opt of visibilityOptions; track opt.id) {
            <label
              [class]="'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition ' + (visibility() === opt.id ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100')"
            >
              <input
                type="radio"
                name="noteVisibility"
                [value]="opt.id"
                [checked]="visibility() === opt.id"
                (change)="visibility.set(opt.id)"
                class="sr-only"
              />
              <span>{{ opt.label }}</span>
            </label>
          }
        </div>

        <button
          type="submit"
          class="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 font-['Outfit']"
        >
          <app-icon name="plus-circle" className="w-3.5 h-3.5 text-[#E67324]" />
          <span>Guardar Nota</span>
        </button>
      </div>
    </form>
  `,
})
export class NoteEditorFormComponent {
  readonly noteAdded = output<NoteDraftPayload>();
  readonly categories = NOTE_CATEGORIES;
  readonly categoryKeys = Object.keys(NOTE_CATEGORIES) as NoteCategory[];
  readonly visibilityOptions = VISIBILITY_OPTIONS;

  readonly title = signal('');
  readonly content = signal('');
  readonly category = signal<NoteCategory>('idea');
  readonly visibility = signal<NoteVisibility>('team');
  readonly isPinned = signal(false);

  handleSubmit(event: Event): void {
    event.preventDefault();
    if (!this.title().trim() || !this.content().trim()) return;
    this.noteAdded.emit({
      title: this.title(),
      content: this.content(),
      category: this.category(),
      visibility: this.visibility(),
      isPinned: this.isPinned(),
    });
    this.title.set('');
    this.content.set('');
    this.isPinned.set(false);
  }
}
