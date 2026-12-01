import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';

interface DepartamentoCadastroModel {
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: string;
}

@Component({
  selector: 'app-departamento-dialog-cadastrar',
  imports: [FormField],
  templateUrl: './departamento-dialog-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentoDialogCadastrarComponent {
  private readonly departamentoService = inject(DepartamentoService);
  private readonly convencaoService = inject(ConvencaoService);

  public readonly fechar = output<{ salvo: boolean; nomeDepartamento?: string }>();

  protected readonly isLoading = signal<boolean>(false);
  protected readonly convencaos = toSignal(
    this.convencaoService.listarConvencao(),
    { initialValue: [] as Convencao[] }
  );

  protected readonly formModel = signal<DepartamentoCadastroModel>({
    dsReduzido: '',
    dsDepartamento: '',
    convencaoId: '',
  });

  protected readonly departamentoForm = form(this.formModel, (schema) => {
    required(schema.dsReduzido, { message: 'O nome reduzido é obrigatório.' });
    maxLength(schema.dsReduzido, 20, {
      message: 'O nome reduzido deve ter no máximo 20 caracteres.',
    });

    required(schema.dsDepartamento, { message: 'O nome do departamento é obrigatório.' });
    maxLength(schema.dsDepartamento, 100, { message: 'O nome do departamento deve ter no máximo 100 caracteres.', });

    required(schema.convencaoId, { message: 'A convenção é obrigatória.' });
  });

  protected onSave(): void {
    if (!this.departamentoForm().valid() || this.isLoading()) return;

    this.isLoading.set(true);
    const dados = this.formModel();
    const payload = {
      dsReduzido: dados.dsReduzido.trim(),
      dsDepartamento: dados.dsDepartamento.trim(),
      convencaoId: dados.convencaoId ? Number(dados.convencaoId) : null,
    } as Partial<Departamento>;

    this.departamentoService.cadastrarDepartamento(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        const nomeSalvo = payload.dsReduzido;
        this.resetForm();
        this.fechar.emit({ salvo: true, nomeDepartamento: nomeSalvo });
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar.emit({ salvo: false });
  }

  private resetForm(): void {
    this.formModel.set({
      dsReduzido: '',
      dsDepartamento: '',
      convencaoId: '',
    });
    this.departamentoForm().reset();
  }
}
