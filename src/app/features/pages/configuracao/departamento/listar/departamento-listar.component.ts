import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal,ViewChild,viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { DepartamentoDialogCadastrarComponent } from '../dialog/departamento-dialog-cadastrar/departamento-dialog-cadastrar.component';
import { DepartamentoDialogDetalharComponent } from '../dialog/departamento-dialog-detalhar/departamento-dialog-detalhar.component';

type SortField = 'dsReduzido' | 'dsDepartamento' | 'convencao';
type SortDirection = 'asc' | 'desc';

export interface DepartamentoDetalharResultado {
  acao: 'atualizado' | 'excluido';
  nomeDepartamento: string;
}

@Component({
  selector: 'app-departamento-listar',
  imports: [ SuccessModalComponent, DepartamentoDialogCadastrarComponent, DepartamentoDialogDetalharComponent],
  templateUrl: './departamento-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './departamento-listar.component.scss',
})
export class DepartamentoListarComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly departamentoService = inject(DepartamentoService);

  protected readonly temPermissaoDepartamentoCadastrar = this.botaoPermissao.permissaoSignal('departamento', 'cadastrar');

  protected readonly cadastrarDialog = viewChild<ElementRef<HTMLDialogElement>>('cadastrarDialog');
  protected readonly detalharDialog = viewChild<ElementRef<HTMLDialogElement>>('detalharDialog');
  protected readonly successModal = viewChild<SuccessModalComponent>('successModal');

  protected readonly mensagemSucessoModal = signal<string>('');
  protected readonly departamentoSelecionado = signal<Departamento | null>(null);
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
      const valorA =
        field === 'convencao' ? (a.convencao?.dsReduzido ?? '') : (a[field] ?? '');
      const valorB =
        field === 'convencao' ? (b.convencao?.dsReduzido ?? '') : (b[field] ?? '');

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
    this.departamentoSelecionado.set({ ...departamento });
    this.detalharDialog()?.nativeElement.showModal();
  }

  protected fecharDetalharDialog(resultado?: DepartamentoDetalharResultado): void {
    this.detalharDialog()?.nativeElement.close();
    this.departamentoSelecionado.set(null);

    if (resultado) {
      if (resultado.acao === 'atualizado') {
        this.mensagemSucessoModal.set(
          `O departamento "${resultado.nomeDepartamento}" foi atualizado com sucesso.`
        );
      } else if (resultado.acao === 'excluido') {
        this.mensagemSucessoModal.set(
          `O departamento "${resultado.nomeDepartamento}" foi excluído com sucesso.`
        );
      }
      this.recarregarDados();
      this.successModal()?.abrir();
    }
  }

  protected cadastrarDepartamento(): void {
    this.cadastrarDialog()?.nativeElement.showModal();
  }

  protected fecharCadastrarDialog(salvo: boolean, nomeDepartamento?: string): void {
    this.cadastrarDialog()?.nativeElement.close();

    if (salvo) {
      this.mensagemSucessoModal.set(
        `O departamento "${nomeDepartamento || 'Departamento'}" foi cadastrado com sucesso.`
      );
      this.recarregarDados();
      this.successModal()?.abrir();
    }
  }

  protected fecharModalSucesso(): void {
    this.successModal()?.fechar();
    this.mensagemSucessoModal.set('');
  }
}
