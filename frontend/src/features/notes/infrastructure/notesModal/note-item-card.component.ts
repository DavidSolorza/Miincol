import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { type TeamNote, NOTE_CATEGORIES, NOTE_VISIBILITY_LABELS } from '../../domain/notes.types';
import { formatBogotaDate } from '../../../../shared/utils/bogota-time.helper';

@Component({
  selector: 'app-note-item-card',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-3.5 sm:p-4 rounded-xl border border-stone-200/80 hover:border-stone-300 shadow-2xs transition-all duration-200 bg-white relative flex flex-col justify-between space-y-2.5">
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span [class]="'px-2 py-0.5 rounded-md text-[10px] font-bold border ' + cat().bgClass + ' ' + cat().textClass + ' ' + cat().borderClass">
              {{ cat().label }}
            </span>
            <span [class]="'px-1.5 py-0.5 rounded-md text-[9.5px] font-bold border ' + vis().badgeClass">
              {{ vis().label }}
            </span>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              (click)="deleted.emit(note().id)"
              class="p-1.5 rounded-lg text-stone-300 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              title="Eliminar nota"
            >
              <app-icon name="trash-2" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <h4 class="text-sm font-bold text-stone-900 leading-snug">{{ note().title }}</h4>
        <p class="text-xs text-stone-600 leading-relaxed whitespace-pre-wrap">{{ note().content }}</p>
      </div>

      <div class="flex items-center justify-between text-[10px] text-stone-400 pt-2 border-t border-stone-100 font-medium">
        <span class="flex items-center gap-1">
          <app-icon name="user" className="w-3 h-3 text-stone-400" />
          <span>{{ note().author }}</span>
        </span>
        <span class="flex items-center gap-1">
          <app-icon name="clock" className="w-3 h-3 text-stone-400" />
          <span>{{ formattedDate() }}</span>
        </span>
      </div>
    </div>
  `,
})
// Tarjeta visual de una nota individual con acciones de fijar y eliminar
export class NoteItemCardComponent {
  // Entrada con los datos de la nota y salidas para fijar o borrar el registro
  readonly note = input.required<TeamNote>();
  readonly togglePin = output<string>();
  readonly deleted = output<string>();

  // Signal computado con la configuración visual de la categoría de la nota
  readonly cat = computed(() => NOTE_CATEGORIES[this.note().category] || NOTE_CATEGORIES.general);
  readonly vis = computed(() => NOTE_VISIBILITY_LABELS[this.note().visibility || 'team'] || NOTE_VISIBILITY_LABELS.team);
  // Signal computado que formatea la fecha de creación en formato local colombiano
  readonly formattedDate = computed(() =>
    formatBogotaDate(this.note().createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  );
}

