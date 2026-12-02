import { Component, inject, signal, ChangeDetectionStrategy, input, output, ViewChild, ElementRef, effect } from '@angular/core';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { Escolaridade } from '@shared/interfaces/configuracao/escolaridade';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { EscolaridadeService } from '@shared/services/configuracao/escolaridade.service';

@Component({
  selector: 'app-escolaridade-dialog-detalhar',
  imports: [  FormField],
  templateUrl: './escolaridade-dialog-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './escolaridade-dialog-detalhar.component.scss',
})
export class EscolaridadeDialogDetalharComponent {

  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly escolaridadeService = inject(EscolaridadeService);

  public readonly escolaridade = input.required<Escolaridade>();
  public readonly fecharModal = output<{ acao: 'atualizado' | 'excluido'; nomeEscolaridade: string } | undefined>();

  @ViewChild('confirmDialogRef') public readonly confirmDialogRef!: ElementRef<HTMLDialogElement>;

  protected readonly isLoading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);

  protected readonly temPermissaoEscolaridadeExcluir = this.botaoPermissao.permissaoSignal('escolaridade', 'excluir');
  protected readonly temPermissaoEscolaridadeAlterar = this.botaoPermissao.permissaoSignal('escolaridade', 'editar');

  protected readonly formModel = signal<Escolaridade>({
    id: 0,
    dsDescricao: ''
  });

  protected readonly escolaridadeForm = form(this.formModel, schema => {
    required(schema.dsDescricao, { message: 'A descrição é obrigatória' });
    maxLength(schema.dsDescricao, 40, { message: 'A descrição deve ter no máximo 40 caracteres' });
    disabled(schema.dsDescricao, { when: () => !this.isEditing() });
  });

  constructor() {
    effect(() => {
      const data = this.escolaridade();
      if (data) {
        this.formModel.set({ ...data });
        this.isEditing.set(false);
      }
    });
  }

  protected ativarEdicao(): void {
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set({ ...this.escolaridade() });
    this.isEditing.set(false);
  }

  protected onDescricaoInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    this.formModel.update((model) => ({ ...model, dsDescricao: value }));
  }

  protected salvarAlteracoes(): void {
    if(this.escolaridadeForm().valid()) {
      this.isLoading.set(true);
      const nomeAtualizado = this.formModel().dsDescricao;

      this.escolaridadeService.editarEscolaridade(this.formModel()).subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.fecharModal.emit({ acao: 'atualizado', nomeEscolaridade: nomeAtualizado });
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
    }
  }

  protected abrirModalConfirmarExclusao(): void {
    if(this.confirmDialogRef) {
      this.confirmDialogRef.nativeElement.showModal();
    }
  }

  protected fecharModalConfirmarExclusao(): void {
    if(this.confirmDialogRef) {
      this.confirmDialogRef.nativeElement.close();
    }
  }

  protected confirmarExclusao(): void {
    this.fecharModalConfirmarExclusao();
    this.isLoading.set(true);
    const nomeExcluido = this.formModel().dsDescricao;

    this.escolaridadeService.excluirEscolaridade(this.formModel().id).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.fecharModal.emit({ acao: 'excluido', nomeEscolaridade: nomeExcluido });
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  protected fechar(): void {
    this.fecharModal.emit(undefined);
  }

}
