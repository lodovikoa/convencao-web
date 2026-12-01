import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal,} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { DepartamentoDetalharResultado } from '../../listar/departamento-listar.component';

interface DepartamentoEdicaoModel {
  id: number;
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: string;
}

@Component({
  selector: 'app-departamento-dialog-detalhar',
  imports: [FormField],
  templateUrl: './departamento-dialog-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentoDialogDetalharComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly departamentoService = inject(DepartamentoService);
  private readonly convencaoService = inject(ConvencaoService);

  public readonly departamento = input.required<Departamento>();
  public readonly fecharModal = output<DepartamentoDetalharResultado | undefined>();

  protected readonly temPermissaoEditar = this.botaoPermissao.permissaoSignal('departamento', 'editar');
  protected readonly temPermissaoExcluir = this.botaoPermissao.permissaoSignal('departamento', 'excluir');
  protected readonly modoEdicao = signal<boolean>(false);
  protected readonly confirmandoExclusao = signal<boolean>(false);
  protected readonly isLoading = signal<boolean>(false);

  protected readonly convencaos = toSignal(
    this.convencaoService.listarConvencao(),
    { initialValue: [] as Convencao[] }
  );

  protected readonly formModel = signal<DepartamentoEdicaoModel>({
    id: 0,
    dsReduzido: '',
    dsDepartamento: '',
    convencaoId: '',
  });

  protected readonly departamentoForm = form(this.formModel, (schema) => {
    required(schema.dsReduzido, { message: 'O nome reduzido é obrigatório.' });
    maxLength(schema.dsReduzido, 20, { message: 'O nome reduzido deve ter no máximo 20 caracteres.' });

    required(schema.dsDepartamento, { message: 'O nome do departamento é obrigatório.' });
    maxLength(schema.dsDepartamento, 100, { message: 'O nome do departamento deve ter no máximo 100 caracteres.' });

    required(schema.convencaoId, { message: 'A convenção é obrigatória.' });
  });

  constructor() {
    effect(() => {
      const item = this.departamento();
      this.modoEdicao.set(false);
      this.confirmandoExclusao.set(false);
      this.sincronizarFormulario(item);
    });
  }

  protected habilitarEdicao(): void {
    this.confirmandoExclusao.set(false);
    this.sincronizarFormulario(this.departamento());
    this.modoEdicao.set(true);
  }

  protected cancelarEdicao(): void {
    this.sincronizarFormulario(this.departamento());
    this.departamentoForm().reset();
    this.modoEdicao.set(false);
  }

  protected solicitarExclusao(): void {
    this.modoEdicao.set(false);
    this.confirmandoExclusao.set(true);
  }

  protected cancelarExclusao(): void {
    this.confirmandoExclusao.set(false);
  }

  protected confirmarExclusao(): void {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    const atual = this.departamento();

    this.departamentoService.excluirDepartamento(atual.id).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.confirmandoExclusao.set(false);
        this.fecharModal.emit({
          acao: 'excluido',
          nomeDepartamento: atual.dsReduzido,
        });
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  protected onSave(): void {
    if (!this.departamentoForm().valid() || this.isLoading()) return;

    this.isLoading.set(true);
    const dados = this.formModel();
    const payload = {
      id: dados.id,
      dsReduzido: dados.dsReduzido.trim(),
      dsDepartamento: dados.dsDepartamento.trim(),
      convencaoId: dados.convencaoId ? Number(dados.convencaoId) : null,
    };

    this.departamentoService.editarDepartamento(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.modoEdicao.set(false);
        this.fecharModal.emit({
          acao: 'atualizado',
          nomeDepartamento: payload.dsReduzido,
        });
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  protected onFechar(): void {
    this.modoEdicao.set(false);
    this.confirmandoExclusao.set(false);
    this.fecharModal.emit(undefined);
  }

  private sincronizarFormulario(item: Departamento): void {
    this.formModel.set({
      id: item.id,
      dsReduzido: item.dsReduzido ?? '',
      dsDepartamento: item.dsDepartamento ?? '',
      convencaoId: item.convencao?.id != null ? String(item.convencao.id) : '',
    });
  }
}
