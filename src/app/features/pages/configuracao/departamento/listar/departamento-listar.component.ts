import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { DepartamentoDialogCadastrarComponent } from '../dialog/departamento-dialog-cadastrar/departamento-dialog-cadastrar.component';
import { DepartamentoDialogDetalharComponent } from '../dialog/departamento-dialog-detalhar/departamento-dialog-detalhar.component';

type SortField = 'dsReduzido' | 'dsDepartamento' | 'convencao';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-departamento-listar',
  imports: [
    SuccessModalComponent,
    DepartamentoDialogCadastrarComponent,
    DepartamentoDialogDetalharComponent,
  ],
  templateUrl: './departamento-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './departamento-listar.component.scss',
})
export class DepartamentoListarComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly departamentoService = inject(DepartamentoService);

  protected readonly temPermissaoDepartamentoCadastrar = this.botaoPermissao.permissaoSignal(
    'departamento',
    'cadastrar',
  );

  private readonly cadastrarDialog = viewChild.required(DepartamentoDialogCadastrarComponent);
  private readonly detalharDialog = viewChild.required(DepartamentoDialogDetalharComponent);
  private readonly successModal = viewChild<SuccessModalComponent>('successModal');

  protected readonly mensagemSucessoModal = signal<string>('');
  protected readonly sortField = signal<SortField>('dsReduzido');
  protected readonly sortDirection = signal<SortDirection>('asc');

  protected readonly departamentosResource = rxResource({
    stream: () => this.departamentoService.listarDepartamentos(),
  });

  protected readonly isLoading = computed(() => this.departamentosResource.isLoading());

  protected readonly departamentosList = computed<Departamento[]>(() => {
    const lista = this.departamentosResource.value() ?? [];
    const field = this.sortField();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return [...lista].sort((a, b) => {
      const valorA = field === 'convencao' ? (a.convencao?.dsReduzido ?? '') : (a[field] ?? '');
      const valorB = field === 'convencao' ? (b.convencao?.dsReduzido ?? '') : (b[field] ?? '');

      return valorA.localeCompare(valorB, 'pt-BR', { sensitivity: 'base' }) * dir;
    });
  });

  protected recarregarDados(): void {
    this.departamentosResource.reload();
  }

  protected ordenar(coluna: SortField): void {
    if (this.sortField() === coluna) {
      this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(coluna);
      this.sortDirection.set('asc');
    }
  }

  protected detalhar(departamento: Departamento): void {
    this.detalharDialog().abrir(departamento.id);
  }

  protected cadastrarDepartamento(): void {
    this.cadastrarDialog().abrir();
  }

  protected onDepartamentoCadastrado(nomeDepartamento: string): void {
    this.exibirSucesso(
      `O departamento "${nomeDepartamento || 'Departamento'}" foi cadastrado com sucesso.`,
    );
  }

  protected onDepartamentoAtualizado(nomeDepartamento: string): void {
    this.exibirSucesso(`O departamento "${nomeDepartamento}" foi atualizado com sucesso.`);
  }

  protected onDepartamentoExcluido(nomeDepartamento: string): void {
    this.exibirSucesso(`O departamento "${nomeDepartamento}" foi excluído com sucesso.`);
  }

  protected fecharModalSucesso(): void {
    this.successModal()?.fechar();
    this.mensagemSucessoModal.set('');
  }

  private exibirSucesso(mensagem: string): void {
    this.mensagemSucessoModal.set(mensagem);
    this.recarregarDados();
    this.successModal()?.abrir();
  }
}
