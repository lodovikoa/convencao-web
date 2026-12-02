import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Escolaridade } from '@shared/interfaces/configuracao/escolaridade';
import { EscolaridadeService } from '@shared/services/configuracao/escolaridade.service';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { EscolaridadeDialogCadastrarComponent } from '../dialog/escolaridade-dialog-cadastrar/escolaridade-dialog-cadastrar.component';
import { EscolaridadeDialogDetalharComponent } from '../dialog/escolaridade-dialog-detalhar/escolaridade-dialog-detalhar.component';

type SortField = 'dsDescricao';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-escolaridade-listar',
  imports: [SuccessModalComponent, EscolaridadeDialogCadastrarComponent, EscolaridadeDialogDetalharComponent ],
  templateUrl: './escolaridade-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './escolaridade-listar.component.scss',
})
export class EscolaridadeListarComponent {
  private readonly botaoPermissao: BotaoPermissaoService = inject(BotaoPermissaoService);
  private readonly escolaridadeService: EscolaridadeService = inject(EscolaridadeService);

  protected readonly temPermissaoCadastrar = this.botaoPermissao.permissaoSignal('escolaridade', 'cadastrar');

  @ViewChild('detalharDialog') protected detalharDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('cadastrarDialog') protected cadastrarDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('successModal') protected successModal?: SuccessModalComponent;

  protected readonly mensagemSucessoModal = signal<string>('');
  protected readonly escolaridadeSelecionada = signal<Escolaridade | null>(null);
  protected readonly sortField = signal<SortField>('dsDescricao');
  protected readonly sortDirection = signal<SortDirection>('asc');

  protected readonly escolaridadesResource = rxResource({
    stream: () => this.escolaridadeService.listarEscolaridades(),
  });

  protected readonly isLoading = computed<boolean>(() => this.escolaridadesResource.isLoading());

  protected readonly escolaridadesList = computed<Escolaridade[]>(() => {
    const lista = this.escolaridadesResource.value() ?? [];
    const fieldName = this.sortField();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return [...lista].sort((a, b) => {
      const valorA = a[fieldName] ?? '';
      const valorB = b[fieldName] ?? '';
      return valorA.localeCompare(valorB, 'pt-BR', { sensitivity: 'base' }) * dir;
    });
  });

  protected recarregarDados(): void {
    this.escolaridadesResource.reload();
  }

  protected ordenar(coluna: SortField): void {
    if (this.sortField() === coluna) {
      this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(coluna);
      this.sortDirection.set('asc');
    }
  }

  protected detalhar(escolaridade: Escolaridade): void {
    this.escolaridadeSelecionada.set({ ...escolaridade });
    this.detalharDialog?.nativeElement.showModal();
  }

  protected fecharDetalharDialog(resultado?: { acao:  'atualizado' | 'excluido'; nomeEscolaridade: string }): void {
    this.detalharDialog?.nativeElement.close();
    this.escolaridadeSelecionada.set(null);

    if(resultado) {
      if (resultado.acao === 'atualizado') {
        this.mensagemSucessoModal.set( `A escolaridade "${resultado.nomeEscolaridade}" foi atualizada com sucesso.`);
      } else if (resultado.acao === 'excluido') {
        this.mensagemSucessoModal.set( `A escolaridade "${resultado.nomeEscolaridade}" foi excluída com sucesso.`);
      }
      this.recarregarDados();
      this.successModal?.abrir();
    }
  }

  protected cadastrar(): void {
    this.cadastrarDialog?.nativeElement.showModal();
  }

  protected fecharCadastrarDialog(salvo: boolean, nomeEscolaridade?: string): void {
    this.cadastrarDialog?.nativeElement.close();

    if (salvo) {
      this.mensagemSucessoModal.set(
        `A escolaridade "${nomeEscolaridade || 'Escolaridade'}" foi cadastrada com sucesso.`
      );
      this.recarregarDados();
      this.successModal?.abrir();
    }
  }

  protected fecharModalSucesso(): void {
    this.successModal?.fechar();
    this.mensagemSucessoModal.set('');
  }
}
