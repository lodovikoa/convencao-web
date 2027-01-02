import { Component, inject, signal, ChangeDetectionStrategy, output, viewChild, ElementRef } from '@angular/core';
import { form, FormField, maxLength, minLength, required } from '@angular/forms/signals';
import { Estado } from '@shared/interfaces/configuracao/estado';
import { EstadoService } from '@shared/services/configuracao/estado.service';

@Component({
  selector: 'app-estado-dialog-cadastrar',
  imports: [FormField],
  templateUrl: './estado-dialog-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estado-dialog-cadastrar.component.scss',
})
export class EstadoDialogCadastrarComponent {
  private readonly estadoService = inject(EstadoService);

  private readonly modalCadastroRef = viewChild.required<ElementRef<HTMLDialogElement>>('modalCadastro');

  // Output emitindo o nome do Estado cadastrado com sucesso.
  public readonly salvo = output<string>();

  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<Omit<Estado, 'id' | 'links'>>({
    dsUf: '',
    dsNome: '',
  });

  protected readonly estadoForm = form(this.formModel, (schema) => {
    required(schema.dsUf, { message: 'A UF é obrigatória' });
    minLength(schema.dsUf, 2, { message: 'A UF deve ter exatamente 2 caracteres' });
    maxLength(schema.dsUf, 2, { message: 'A UF deve ter exatamente 2 caracteres' });

    required(schema.dsNome, { message: 'O nome do estado é obrigatório' });
    minLength(schema.dsNome, 3, { message: 'O nome deve ter no mínimo 3 caracteres' });
    maxLength(schema.dsNome, 50, { message: 'O nome deve ter no máximo 50 caracteres' });
  });

  public abrir(): void {
    this.resetForm();
    this.modalCadastroRef().nativeElement.showModal();
  }

  public fechar(): void {
    this.modalCadastroRef().nativeElement.close();
  }

  // Mantido apenas para forçar a caixa alta na UF de forma fluida enquanto digita
  protected onUfInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const upperValue = input.value.toUpperCase();
    if (input.value !== upperValue) {
      input.value = upperValue;
    }
    this.estadoForm.dsUf().value.set(upperValue);
  }

  protected onSave(): void {
    if (this.estadoForm().invalid()) return;

    this.isLoading.set(true);
    const dadosFormulario = this.formModel();
    const nomeEstado = dadosFormulario.dsNome.trim();

    const payload: Partial<Estado> = {
      dsUf: dadosFormulario.dsUf.trim().toUpperCase(),
      dsNome: nomeEstado,
    };

    this.estadoService.cadastrarEstado(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.resetForm();
        this.salvo.emit(nomeEstado);
        this.fechar();
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar();
  }

  private resetForm(): void {
    this.formModel.set({ dsUf: '', dsNome: '' });
    this.estadoForm().reset();
  }
}
