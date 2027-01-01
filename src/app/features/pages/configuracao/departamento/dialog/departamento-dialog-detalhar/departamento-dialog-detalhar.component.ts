import { ChangeDetectionStrategy, Component, ElementRef, inject, OnInit, output, signal, viewChild, } from '@angular/core';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { ConfirmDialogComponent } from '@features/pages/dialogo/confirm-dialog/confirm-dialog.component';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';

export interface DepartamentoDetalheFormModel {
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: string;
}

export interface DepartamentoEditarPayload {
  id: number;
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: number | null;
}

@Component({
  selector: 'app-departamento-dialog-detalhar',
  imports: [FormField, ConfirmDialogComponent],
  templateUrl: './departamento-dialog-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentoDialogDetalharComponent implements OnInit {
  private readonly departamentoService = inject(DepartamentoService);
  private readonly convencaoService = inject(ConvencaoService);
  private readonly botaoPermissao = inject(BotaoPermissaoService);

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialogElement');
  private readonly confirmDialogExcluir = viewChild.required(ConfirmDialogComponent);

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly isLoading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly departamentoId = signal<number | null>(null);
  protected readonly departamentoCompleto = signal<Departamento | null>(null);
  protected readonly convencaos = signal<Convencao[]>([]);

  protected readonly temPermissaoEditar = this.botaoPermissao.permissaoSignal('departamento', 'editar');
  protected readonly temPermissaoExcluir = this.botaoPermissao.permissaoSignal('departamento', 'excluir');

  protected readonly formModel = signal<DepartamentoDetalheFormModel>({
    dsReduzido: '',
    dsDepartamento: '',
    convencaoId: '',
  });

  protected readonly departamentoForm = form(this.formModel, (schema) => {
    required(schema.dsReduzido, { message: 'O nome reduzido é obrigatório.' });
    maxLength(schema.dsReduzido, 20, { message: 'O nome reduzido deve ter no máximo 20 caracteres.' });
    disabled(schema.dsReduzido, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.dsDepartamento, { message: 'O nome do departamento é obrigatório.' });
    maxLength(schema.dsDepartamento, 100, { message: 'O nome do departamento deve ter no máximo 100 caracteres.' });
    disabled(schema.dsDepartamento, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.convencaoId, { message: 'A convenção é obrigatória.' });
    disabled(schema.convencaoId, { when: () => !this.isEditing() || !this.temPermissaoEditar() });
  });

  public ngOnInit(): void {
    this.carregarConvencoes();
  }

  public abrir(id: number): void {
    this.departamentoId.set(id);
    this.isEditing.set(false);
    this.isLoading.set(true);
    this.dialogRef()?.nativeElement.showModal();
    this.carregarDados(id);
  }

  protected fechar(): void {
    this.dialogRef()?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    if (!this.temPermissaoEditar()) return;
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set(this.mapearDepartamentoParaForm(this.departamentoCompleto()));
    this.isEditing.set(false);
  }

  protected salvarAlteracoes(): void {
    const atual = this.departamentoCompleto();
    if (!this.temPermissaoEditar() || !this.departamentoForm().valid() || !atual || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    const model = this.formModel();
    const nomeReduzido = model.dsReduzido.trim();
    const payload: DepartamentoEditarPayload = {
      id: atual.id,
      dsReduzido: nomeReduzido,
      dsDepartamento: model.dsDepartamento.trim(),
      convencaoId: model.convencaoId !== '' ? Number(model.convencaoId) : null,
    };

    this.departamentoService.editarDepartamento(payload).subscribe({
      next: () => this.finalizarOperacao(this.atualizado, nomeReduzido),
      error: () => this.isLoading.set(false),
    });
  }

  protected abrirModalConfirmarExclusao(): void {
    if (!this.temPermissaoExcluir()) return;

    const atual = this.departamentoCompleto();
    this.confirmDialogExcluir().abrir({
      titulo: 'Confirmar Exclusão do registro',
      mensagem: 'Tem certeza que deseja excluir o Departamento:',
      nomeItem: atual?.dsReduzido ?? atual?.dsDepartamento ?? '',
      textoConfirmar: 'EXCLUIR',
      variante: 'error',
    });
  }

  protected confirmarExclusao(): void {
    if (!this.temPermissaoExcluir() || this.isLoading()) return;

    const id = this.departamentoId();
    const atual = this.departamentoCompleto();
    const nome = atual?.dsReduzido ?? atual?.dsDepartamento ?? '';
    if (!id) return;

    this.isLoading.set(true);

    this.departamentoService.excluirDepartamento(id).subscribe({
      next: () => {
        this.confirmDialogExcluir().fechar();
        this.finalizarOperacao(this.excluido, nome);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private carregarConvencoes(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => this.convencaos.set(lista),
      error: () => {},
    });
  }

  private carregarDados(id: number): void {
    this.departamentoService.buscarDepartamentoPorId(id).subscribe({
      next: (departamento) => {
        this.departamentoCompleto.set(departamento);
        this.formModel.set(this.mapearDepartamentoParaForm(departamento));
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private mapearDepartamentoParaForm(departamento: Departamento | null): DepartamentoDetalheFormModel {
    return {
      dsReduzido: departamento?.dsReduzido ?? '',
      dsDepartamento: departamento?.dsDepartamento ?? '',
      convencaoId:
        departamento?.convencao?.id !== undefined && departamento?.convencao?.id !== null ? String(departamento.convencao.id) : '',
    };
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.isLoading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  private resetForm(): void {
    this.formModel.set({
      dsReduzido: '',
      dsDepartamento: '',
      convencaoId: '',
    });
    this.isEditing.set(false);
    this.departamentoId.set(null);
    this.departamentoCompleto.set(null);
    this.departamentoForm().reset();
  }
}
