import { Component, ChangeDetectionStrategy, input, output, inject, signal } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import { SyncCoordinatorService } from '../../../../core/offline/application/sync-coordinator.service';

@Component({
  selector: 'app-phase-header-bar',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          (click)="toggleMobileMenu.emit()"
          class="lg:hidden p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 transition cursor-pointer"
          title="Abrir menú lateral"
        >
          <app-icon name="menu" className="w-5 h-5" />
        </button>

        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-[11px] font-black uppercase tracking-wider text-stone-900 bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200/80 font-['Outfit'] shadow-2xs">
            {{ phaseName() }}
          </span>
        </div>
      </div>

      <div class="flex items-center gap-2 ml-auto">
        @if (canEdit()) {
          <button
            type="button"
            (click)="handleSave()"
            [disabled]="saving()"
            class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#8B251E] hover:bg-[#721F19] text-white transition-all cursor-pointer active:scale-95 shadow-2xs disabled:opacity-60 font-['Outfit']"
            title="Guardar y sincronizar cambios de la fase"
          >
            <app-icon name="check" className="w-3.5 h-3.5 text-white" />
            <span>{{ saving() ? 'Guardando...' : 'Guardar' }}</span>
          </button>

          @if (!hasMaxObjectives()) {
            <button
              type="button"
              (click)="openCreateObjective.emit()"
              class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-stone-800 hover:text-stone-950 bg-white hover:bg-stone-50 border border-stone-200/90 hover:border-stone-300 transition-all cursor-pointer active:scale-95 shadow-2xs font-['Outfit']"
              title="Crear nuevo objetivo (Máx 4)"
            >
              <app-icon name="plus" className="w-4 h-4 text-[#E67324]" />
              <span>Nuevo Objetivo</span>
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class PhaseHeaderBarComponent {
  private readonly toastService = inject(ToastService);
  private readonly syncCoordinator = inject(SyncCoordinatorService, { optional: true });
  readonly saving = signal(false);

  readonly phaseName = input.required<string>();
  readonly objectivesCount = input.required<number>();
  readonly hasMaxObjectives = input.required<boolean>();
  readonly canEdit = input<boolean>(true);

  readonly toggleMobileMenu = output<void>();
  readonly resetToDefaults = output<void>();
  readonly openCreateObjective = output<void>();

  async handleSave(): Promise<void> {
    this.saving.set(true);
    try {
      await this.syncCoordinator?.syncNow();
      this.toastService.toast.success(`Cambios de ${this.phaseName()} guardados y sincronizados`, 'Guardado');
    } catch {
      this.toastService.toast.info('Cambios guardados localmente. Se sincronizarán al recuperar conexión.', 'Guardado Local');
    } finally {
      this.saving.set(false);
    }
  }
}

