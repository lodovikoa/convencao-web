import { Component, ChangeDetectionStrategy, inject, output, signal, viewChild, ElementRef } from '@angular/core';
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

  private readonly modalCadastro = viewChild<ElementRef<HTMLDialogElement>>('modalCadastro');

  private readonly profissaoService: ProfissaoService = inject(ProfissaoService);
  public readonly fechar = output<{ salvo: boolean; nomeProfissao?: string }>();
  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<Omit<Profissao, 'id' | 'links'>>({
    dsDescricao: '',
    dsCBO: ''
  });

  protected readonly profissaoForm = form(this.formModel, schema => {
    required(schema.dsDescricao, { message: 'A profissão é de preenchimento obrigatório.' })
    maxLength(schema.dsDescricao, 150, { message: 'A profissão pode ter até 150 caracteres' })

    minLength(schema.dsCBO, 6, { message: 'O CBO deve conter exatamente 6 caracteres numéricos' })
    maxLength(schema.dsCBO, 7, { message: 'O CBO deve conter exatamente 6 caracteres numéricos' })
  });

  protected onSave(): void {
    if (this.profissaoForm().valid()) {
      this.isLoading.set(true);
      const dadosFormulario = this.formModel();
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
    this.formModel.set({ dsCBO: '', dsDescricao: '' });

    // Reseta o estado de toque/sujeira e validações do formuário reativo por signal
    this.profissaoForm().reset();
  }

  onCancel(): void {
    this.resetForm(); // Limpar dados e estados do formulário
    this.fechar.emit({ salvo: false });
  }

  public abrir(): void {
    this.modalCadastro()?.nativeElement.showModal();
  }

  public fecharModal(): void {
    this.modalCadastro()?.nativeElement.close();
  }

  protected aplicarMascaraNumeros(campo: 'dsCBO', maxLengthNum: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const valorLimpo = input.value.replace(/\D/g, '').slice(0, maxLengthNum);
    input.value = valorLimpo;

    this.formModel.update(model => ({
      ...model,
      [campo]: valorLimpo
    }));
  }

}
