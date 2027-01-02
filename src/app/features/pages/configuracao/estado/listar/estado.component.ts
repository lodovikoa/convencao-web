import { Component, inject, signal, computed, ChangeDetectionStrategy, ViewChild, ElementRef, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { EstadoService } from '@shared/services/configuracao/estado.service';
import { Estado } from '@shared/interfaces/configuracao/estado';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { EstadoDialogCadastrarComponent } from '../dialog/estado-dialog-cadastrar/estado-dialog-cadastrar.component';
import { EstadoDialogDetalharComponent } from '../dialog/estado-dialog-detalhar/estado-dialog-detalhar.component';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';

interface PaginationParams {
  page: number;
  size: number;
  sort: string;
}

@Component({
  selector: 'app-estado',
  imports: [ EstadoDialogCadastrarComponent, EstadoDialogDetalharComponent, SuccessModalComponent ],
  templateUrl: './estado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estado.component.scss',
})
export class EstadoComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly estadoService = inject(EstadoService);

  private readonly cadastrarDialog = viewChild.required(EstadoDialogCadastrarComponent);
  private readonly detalharDialog = viewChild.required(EstadoDialogDetalharComponent);
  @ViewChild('successModal') protected readonly successModal!: SuccessModalComponent;

  protected readonly mensagemSucessoModal = signal<string>('');

  protected readonly temPermissaoEstadoCadastrar = this.botaoPermissao.permissaoSignal('estado', 'cadastrar');

  private readonly queryParams = signal<PaginationParams>({ page: 0, size: 10, sort: 'dsNome,asc' });

  protected readonly estadosResource = rxResource({
    params: () => this.queryParams(),
    stream: ({ params }) => this.estadoService.listarEstados(params.page, params.size, params.sort),
  });

  protected readonly isLoading = computed(() => this.estadosResource.isLoading());
  protected readonly estadosResponse = computed(() => this.estadosResource.value() as RespostaPaginada<Estado> | undefined);
  protected readonly estadosList = computed(() => this.estadosResponse()?.content ?? []);

  protected recarregarDados(): void {
    this.estadosResource.reload();
  }

  protected ordenar(coluna: string): void {
    const atual = this.queryParams();
    const [col, dir] = atual.sort.split(',');
    const novaDir = col === coluna && dir === 'asc' ? 'desc' : 'asc';

    this.queryParams.set({ ...atual, page: 0, sort: `${coluna},${novaDir}`, });
  }

  protected mudarPagina(pagina: number): void {
    const pageTotal = this.estadosResponse()?.pageable?.pageTotal || 1;
    if (pagina < 0 || pagina >= pageTotal) return;

    this.queryParams.update((atual) => ({ ...atual, page: pagina }));
  }

  protected mudarItensPorPagina(event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const novoSize = Number(selectElement.value);

    this.queryParams.update((atual) => ({ ...atual, page: 0, size: novoSize }));
  }

  protected detalhar(estado: Estado): void {
    this.detalharDialog().abrir(estado);
  }

  protected onEstadoAtualizado(nomeEstado: string): void {
    this.exibirSucesso(`O estado "${nomeEstado}" foi atualizado com sucesso.`);
  }

  protected onEstadoExcluido(nomeEstado: string): void {
    this.exibirSucesso(`O estado "${nomeEstado}" foi excluído com sucesso.`);
  }

  protected cadastrarEstado(): void {
    this.cadastrarDialog().abrir();
  }

  protected fecharCadastrarDialog(salvo: boolean, nomeEstado?: string): void {
    this.cadastrarDialog().fechar();

    if (salvo) {
      this.onEstadoCadastrado(nomeEstado || 'Estado');
    }
  }

  protected onEstadoCadastrado(nomeEstado: string): void {
    this.exibirSucesso(`O estado "${nomeEstado}" foi cadastrado com sucesso.`);
  }

  protected fecharModalSucesso(): void {
    this.successModal?.fechar();
    this.mensagemSucessoModal.set('');
  }

  private exibirSucesso(mensagem: string): void {
    this.mensagemSucessoModal.set(mensagem);
    this.recarregarDados();
    this.successModal?.abrir();
  }
}
