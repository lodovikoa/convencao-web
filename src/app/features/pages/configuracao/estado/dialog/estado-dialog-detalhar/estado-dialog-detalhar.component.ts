import { Component, inject, signal, ChangeDetectionStrategy, ViewChild, ElementRef, output, viewChild } from '@angular/core';
import { Estado } from '@shared/interfaces/configuracao/estado';
import { EstadoService } from '@shared/services/configuracao/estado.service';
import { form, required, minLength, maxLength, FormField, disabled } from '@angular/forms/signals';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { ConfirmDialogComponent } from '@features/pages/dialogo/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-estado-dialog-detalhar',
  imports: [FormField, ConfirmDialogComponent],
  templateUrl: './estado-dialog-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estado-dialog-detalhar.component.scss',
})
export class EstadoDialogDetalharComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly estadoService = inject(EstadoService);

  @ViewChild('dialogElement') private readonly dialogRef!: ElementRef<HTMLDialogElement>;
  private readonly confirmDialogExcluir = viewChild.required(ConfirmDialogComponent);

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly isLoading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly estadoId = signal<number | null>(null);
  protected readonly estadoOriginal = signal<Estado | null>(null);

  protected readonly temPermissaoEstadoExcluir = this.botaoPermissao.permissaoSignal('estado', 'excluir');
  protected readonly temPermissaoEstadoAlterar = this.botaoPermissao.permissaoSignal('estado', 'editar');

  protected readonly formModel = signal<Estado>({
    id: 0,
    dsUf: '',
    dsNome: '',
    links: [],
  });

  protected readonly estadoForm = form(this.formModel, (schema) => {
    required(schema.dsUf, { message: 'A UF é obrigatória' });
    minLength(schema.dsUf, 2, { message: 'Informe os 2 caracteres da UF' });
    maxLength(schema.dsUf, 2, { message: 'Informe os 2 caracteres da UF' });
    disabled(schema.dsUf, { when: () => !this.isEditing() || !this.temPermissaoEstadoAlterar() });

    required(schema.dsNome, { message: 'O nome é obrigatório' });
    minLength(schema.dsNome, 3, { message: 'O nome deve ter no mínimo 3 caracteres' });
    maxLength(schema.dsNome, 50, { message: 'O nome deve ter no máximo 50 caracteres' });
    disabled(schema.dsNome, { when: () => !this.isEditing() || !this.temPermissaoEstadoAlterar() });
  });

  private mapearEstadoParaForm(estado: Estado | null): Estado {
    return {
      id: estado?.id ?? 0,
      dsUf: estado?.dsUf ?? '',
      dsNome: estado?.dsNome ?? '',
      links: estado?.links ? [...estado.links] : [],
    };
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.isLoading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  public abrir(estado: Estado): void {
    this.estadoId.set(estado.id);
    this.estadoOriginal.set({ ...estado, links: estado.links ? [...estado.links] : [] });
    this.formModel.set(this.mapearEstadoParaForm(estado));
    this.isEditing.set(false);
    this.isLoading.set(false);
    this.dialogRef?.nativeElement.showModal();
  }

  protected fechar(): void {
    this.dialogRef?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    if (!this.temPermissaoEstadoAlterar()) return;
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set(this.mapearEstadoParaForm(this.estadoOriginal()));
    this.isEditing.set(false);
  }

  protected onUfInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const upperValue = input.value.toUpperCase();
    this.formModel.update((model) => ({ ...model, dsUf: upperValue }));
  }

  protected onNomeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.formModel.update((model) => ({ ...model, dsNome: input.value }));
  }

  protected salvarAlteracoes(): void {
    if (!this.temPermissaoEstadoAlterar() || !this.estadoForm().valid() || !this.estadoOriginal()) return;

    this.isLoading.set(true);
    const model = this.formModel();
    const original = this.estadoOriginal()!;
    const nomeAtualizado = model.dsNome.trim();

    const payload: Estado = {
      ...original,
      id: original.id,
      dsUf: model.dsUf.trim().toUpperCase(),
      dsNome: nomeAtualizado,
    };

    this.estadoService.editarEstado(payload).subscribe({
      next: () => this.finalizarOperacao(this.atualizado, nomeAtualizado),
      error: () => this.isLoading.set(false),
    });
  }

  protected abrirModalConfirmarExclusao(): void {
    if (!this.temPermissaoEstadoExcluir()) return;

    this.confirmDialogExcluir().abrir({
      titulo: 'Confirmar Exclusão do registro',
      mensagem: 'Tem certeza que deseja excluir o Estado:',
      nomeItem: this.estadoOriginal()?.dsNome ?? this.formModel().dsNome,
      textoConfirmar: 'EXCLUIR',
      variante: 'error',
    });
  }

  protected confirmarExclusao(): void {
    if (!this.temPermissaoEstadoExcluir()) return;

    const id = this.estadoId() ?? this.estadoOriginal()?.id;
    const nomeExcluido = this.estadoOriginal()?.dsNome ?? this.formModel().dsNome;
    if (!id) return;

    this.isLoading.set(true);

    this.estadoService.excluirEstado(id).subscribe({
      next: () => {
        this.confirmDialogExcluir().fechar();
        this.finalizarOperacao(this.excluido, nomeExcluido);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private resetForm(): void {
    this.formModel.set({
      id: 0,
      dsUf: '',
      dsNome: '',
      links: [],
    });
    this.isEditing.set(false);
    this.estadoId.set(null);
    this.estadoOriginal.set(null);
    this.estadoForm().reset();
  }
}
