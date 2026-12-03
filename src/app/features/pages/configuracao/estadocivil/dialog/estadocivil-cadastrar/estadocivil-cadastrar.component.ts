import { Component, inject, signal, ChangeDetectionStrategy, output } from '@angular/core';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Estadocivil, EstadoCivilCadastroModel } from '@shared/interfaces/configuracao/estadocivil';
import { EstadocivilService } from '@shared/services/configuracao/estadocivil.service';

@Component({
  selector: 'app-estadocivil-cadastrar',
  imports: [ FormField ],
  templateUrl: './estadocivil-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estadocivil-cadastrar.component.scss',
})
export class EstadocivilCadastrarComponent {

  private readonly estadoCivilService = inject(EstadocivilService);
  public readonly fechar = output<{ salvo: boolean; nomeEstadoCivil?: string }>();
  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<EstadoCivilCadastroModel>({
    dsEstadoCivil: '',
  });

  protected readonly estadocivilForm = form(this.formModel, (schema) => {
    required(schema.dsEstadoCivil, { message: 'O nome do estado civil é obrigatório.' });
    maxLength(schema.dsEstadoCivil, 30, { message: 'O nome do estado civil deve ter no máximo 30 caracteres.' });
  });

  protected onSave(): void {
    if (!this.estadocivilForm().valid() || this.isLoading()) return;

    this.isLoading.set(true);
    const dados = this.formModel();
    const payload = {
      dsEstadoCivil: dados.dsEstadoCivil.trim(),
    } as Partial<Estadocivil>;

    this.estadoCivilService.cadastrar(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.resetForm();
        this.fechar.emit({ salvo: true, nomeEstadoCivil: payload.dsEstadoCivil });
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  private resetForm(): void {
    this.formModel.set({
      dsEstadoCivil: '',
    });
    this.estadocivilForm().reset();
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar.emit({ salvo: false });
  }

}
