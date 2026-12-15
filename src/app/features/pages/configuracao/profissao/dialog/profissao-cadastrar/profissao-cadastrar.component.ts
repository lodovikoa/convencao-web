import { Component, ChangeDetectionStrategy, inject, output, signal } from '@angular/core';
import { form, FormField, maxLength, minLength, required } from '@angular/forms/signals';
import { Profissao } from '@shared/interfaces/configuracao/profissao';
import { ProfissaoService } from '@shared/services/configuracao/profissao.service';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';

@Component({
  selector: 'app-profissao-cadastrar',
  imports: [ NgxMaskDirective, FormField ],
  providers: [ provideNgxMask() ],
  templateUrl: './profissao-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './profissao-cadastrar.component.scss',
})
export class ProfissaoCadastrarComponent {

  private readonly profissaoService: ProfissaoService = inject(ProfissaoService);
  public readonly fechar = output<{ salvo: boolean; nomeProfissao?: string }>();
  protected readonly isLoading = signal<boolean>(false);

  protected readonly forModel = signal<Omit<Profissao, 'id' | 'links'>>({
    dsDescricao: '',
    dsCBO: ''
  });

  protected readonly profissaoForm = form(this.forModel, schema => {
    required(schema.dsDescricao, { message: 'A profissão é de preenchimento obrigatório.' })
    maxLength(schema.dsDescricao, 150, { message: 'A profissão pode ter até 150 caracteres' })

    minLength(schema.dsCBO, 6, { message: 'O CBO deve conter exatamente 6 caracteres numéricos-min' })
    maxLength(schema.dsCBO, 7, { message: 'O CBO deve conter exatamente 6 caracteres numéricos-max' })
  });

  protected onSave(): void {
    if (this.profissaoForm().valid()) {
      this.isLoading.set(true);
      const dadosFormulario = this.forModel();
      const cboSemMascara = (dadosFormulario.dsCBO ?? '').replace(/\D/g, '');
      const nomeProfissaoCadastrado = dadosFormulario.dsDescricao.trim();

      const payload: Omit<Profissao, 'id' | 'links'> = {
        ...dadosFormulario,
        dsDescricao: nomeProfissaoCadastrado,
        dsCBO: cboSemMascara
      };

      this.profissaoService.cadastrar(payload as Profissao).subscribe({
        next: () => {
          this.isLoading.set(false);
          this.resetForm();
          this.fechar.emit({ salvo: true, nomeProfissao: nomeProfissaoCadastrado });
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
    }
  }

  private resetForm(): void {
    // Reseta valores do model
    this.forModel.set({ dsCBO: '', dsDescricao: '' });

    // Reseta o estado de toque/sujeira e validações do formuário reativo por signal
    this.profissaoForm().reset();
  }

  onCancel(): void {
    this.resetForm(); // Limpar dados e estados do formulário
    this.fechar.emit({ salvo: false });
  }

}
