import { Component, ChangeDetectionStrategy, inject, input, output, signal, effect } from '@angular/core';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Estadocivil, EstadoCivilDetalharResultado } from '@shared/interfaces/configuracao/estadocivil';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { EstadocivilService } from '@shared/services/configuracao/estadocivil.service';

@Component({
  selector: 'app-estadocivil-detalhar',
  imports: [ FormField ],
  templateUrl: './estadocivil-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estadocivil-detalhar.component.scss',
})
export class EstadocivilDetalharComponent {

  private botaoPermissao = inject(BotaoPermissaoService);
  private estadoCivilService = inject(EstadocivilService);

  public readonly estadoCivil = input.required<Estadocivil>();
  public readonly fecharModal = output<EstadoCivilDetalharResultado | undefined>();

  protected readonly temPermissaoEstadoCivilEditar = this.botaoPermissao.permissaoSignal('estadoCivil', 'editar');
  protected readonly temPermissaoEstadoCivilExcluir = this.botaoPermissao.permissaoSignal('estadoCivil', 'excluir');
  protected readonly modoEdicao = signal<boolean>(false);
  protected readonly confirmandoExclusao = signal<boolean>(false);
  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<Estadocivil>({
    id: 0,
    dsEstadoCivil: ''
  });

  protected readonly estadoCivilForm = form(this.formModel, (schema) => {
    required(schema.dsEstadoCivil, { message: 'O estado civil é obrigatório.' });
    maxLength(schema.dsEstadoCivil, 30, { message: 'O estado civil deve ter no máximo 30 caracteres.' });
  });

  constructor() {
    effect(() => {
      const item = this.estadoCivil();
      this.modoEdicao.set(false);
      this.confirmandoExclusao.set(false);
      this.sincronizarFormulario(item);
    })
  }

  private sincronizarFormulario(item: Estadocivil) {
    this.formModel.set({
      id: item.id,
      dsEstadoCivil: item.dsEstadoCivil ?? ''
    });
  }

  protected habilitarEdicao(): void {
    this.confirmandoExclusao.set(false);
    this.sincronizarFormulario(this.estadoCivil());
    this.modoEdicao.set(true);
  }

  protected cancelarEdicao(): void {
    this.modoEdicao.set(false);
    this.estadoCivilForm().reset();
    this.sincronizarFormulario(this.estadoCivil());
  }

  protected solicitarExclusao(): void {
    this.modoEdicao.set(false);
    this.confirmandoExclusao.set(true);
  }

  protected cancelarExclusao(): void {
    this.confirmandoExclusao.set(false);
  }

  protected confirmarExclusao(): void {
    if(this.isLoading()) return;
    this.isLoading.set(true);
    const atual = this.estadoCivil();

    this.estadoCivilService.excluir(atual.id).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.confirmandoExclusao.set(false);
        this.fecharModal.emit({
          acao: 'excluido',
          nomeEstadoCivil: atual.dsEstadoCivil
        });
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  protected onSave(): void {
    if(!this.estadoCivilForm().valid() || this.isLoading()) return;

    this.isLoading.set(true);
    const dados = this.formModel();
    const payload: Estadocivil = {
      id: dados.id,
      dsEstadoCivil: dados.dsEstadoCivil.trim()
    };

    this.estadoCivilService.editar(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.modoEdicao.set(false);
        this.fecharModal.emit({
          acao: 'atualizado',
          nomeEstadoCivil: payload.dsEstadoCivil
        });
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  protected onFechar(): void {
    this.modoEdicao.set(false);
    this.confirmandoExclusao.set(false);
    this.fecharModal.emit(undefined);
  }

}
