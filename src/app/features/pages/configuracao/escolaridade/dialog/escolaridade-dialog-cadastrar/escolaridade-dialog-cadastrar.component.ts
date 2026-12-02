import { Component, inject, signal, ChangeDetectionStrategy, output } from '@angular/core';
import { Escolaridade } from '@shared/interfaces/configuracao/escolaridade';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { EscolaridadeService } from '@shared/services/configuracao/escolaridade.service';

@Component({
  selector: 'app-escolaridade-dialog-cadastrar',
  imports: [ FormField  ],
  templateUrl: './escolaridade-dialog-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './escolaridade-dialog-cadastrar.component.scss',
})
export class EscolaridadeDialogCadastrarComponent {

  private readonly escolaridadeService = inject(EscolaridadeService);
  public readonly fecharModal = output<{ salvo: boolean; nomeEscolaridade?: string }>();
  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<Omit<Escolaridade, 'id'>>({
    dsDescricao: ''
  });

  protected readonly escolaridadeForm = form(this.formModel, schema => {
    required(schema.dsDescricao, { message: 'A descrição é obrigatória' });
    maxLength(schema.dsDescricao, 40, { message: 'A descrição deve ter no máximo 40 caracteres' });
  });

  protected onSave(): void {
    if (this.escolaridadeForm().valid()) {
      this.isLoading.set(true);
      const dadosFormulario = this.formModel();
      const nomeEscolaridadeCadastrada = dadosFormulario.dsDescricao;

      this.escolaridadeService.cadastrarEscolaridade(dadosFormulario as Escolaridade).subscribe({
        next: () => {
          this.isLoading.set(false);
          this.resetForm();
          this.fecharModal.emit({ salvo: true, nomeEscolaridade: nomeEscolaridadeCadastrada });
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
    }
  }

  private resetForm(): void {
    this.formModel.set({  dsDescricao: '' });
    this.escolaridadeForm().reset();
  }

  protected onCancel(): void {
    this.resetForm();
    this.fecharModal.emit({ salvo: false });
  }

}
