import { Component, ChangeDetectionStrategy, inject, ViewChild, signal, computed, effect } from '@angular/core';
import { PlanoContasService } from '@shared/services/configuracao/plano-contas.service';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { PlanoContasCadastrarComponent } from '../dialog/plano-contas-cadastrar/plano-contas-cadastrar.component';
import { FiltroPlanoContasModel, PlanoContas } from '@shared/interfaces/configuracao/plano-contas';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { PlanoContasDetalharComponent } from '../dialog/plano-contas-detalhar/plano-contas-detalhar.component';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';

export type CampoOrdenacao = 'cdConta' | 'tpConta' | 'dsConta';
export type DirecaoOrdenacao = 'asc' | 'desc';

@Component({
  selector: 'app-plano-contas-listar',
  imports: [ SuccessModalComponent, PlanoContasCadastrarComponent, PlanoContasDetalharComponent ],
  templateUrl: './plano-contas-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './plano-contas-listar.component.scss',
})
export class PlanoContasListarComponent {
  private botaoPermissao = inject(BotaoPermissaoService);

  protected readonly temPermissaoCadastrar = this.botaoPermissao.permissaoSignal('planoContas', 'cadastrar');

  private readonly planoContasService = inject(PlanoContasService);
  @ViewChild('dialogCadastrar') protected readonly dialogCadastrar!: PlanoContasCadastrarComponent;
  @ViewChild('dialogDetalhar') protected readonly dialogDetalhar!: PlanoContasDetalharComponent;
  @ViewChild('successModal') protected readonly successModal!: SuccessModalComponent;

  // Estado reativo de ordenação (padrão: cdConta ASC)
  protected readonly sortField = signal<CampoOrdenacao>('cdConta');
  protected readonly sortDirection = signal<DirecaoOrdenacao>('asc');
  protected readonly sortParam = computed(() => `${this.sortField()},${this.sortDirection()}`);

  protected readonly mensagemSucessoModal = signal<string>('');

  // Modelo reativo utilizado Signal puro
  protected readonly filtroModel = signal<FiltroPlanoContasModel>({
    cdConta: null,
    tpConta: '',
    dsConta: '',
  });

  // Estados reativos da paginação e controles
  protected readonly page = signal<number>(0);
  protected readonly size = signal<number>(10);
  protected readonly loading = signal<boolean>(false);
  protected readonly triggerReload = signal<number>(0);

  // Signal com debounce aplicados sobre as propridades do model
  protected readonly filtroCdConta = toSignal(
    toObservable(computed(() => this.filtroModel().cdConta)).pipe(debounceTime(1000),distinctUntilChanged()), { initialValue: null }
  );

  protected readonly filtroTpConta = toSignal(
    toObservable(computed(() => this.filtroModel().tpConta)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly filtroDsConta = toSignal(
    toObservable(computed(() => this.filtroModel().dsConta)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly planosContas = signal<PlanoContas[]>([]);
  protected paginaAtual = signal<RespostaPaginada<PlanoContas> | null>(null);

  // Computed properties para paginação e controle visual
  protected readonly totalPages =    computed(() => this.paginaAtual()?.pageable.pageTotal ?? 0);
  protected readonly totalElements = computed(() => this.paginaAtual()?.pageable.elementsTotal ?? 0);
  protected readonly isFirst =       computed(() => this.paginaAtual()?.pageable.pageFirst ?? 0);
  protected readonly isLast =        computed(() => this.paginaAtual()?.pageable.pageLast ?? 0);

  constructor() {
    effect(() => {
      const currentPage = this.page();
      const currentSize = this.size();
      const cdConta = this.filtroCdConta();
      const tpConta = this.filtroTpConta();
      const dsConta = this.filtroDsConta();
      const sort = this.sortParam();
      this.triggerReload();

      this.carregarPlanosContas(currentPage, currentSize, cdConta, tpConta, dsConta, sort);
    });
  }

  protected carregarPlanosContas(page: number, size: number, cdConta?: number | null, tpConta?: string, dsConta?: string, sort: string = 'cdConta,asc') {
    this.loading.set(true);
    this.planoContasService.listarPaginado(page, size, cdConta, dsConta, tpConta, sort).subscribe({
      next: (response) => {
        this.planosContas.set(response.content);
        this.paginaAtual.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar Plano de Contas: ', err);
        this.loading.set(false);
      }
    });
  }

  // Atualizador reativo centralizado do model de filtros
  protected atualizarFiltros(campo: keyof FiltroPlanoContasModel, event: Event): void {
    const input = event.target as HTMLInputElement;
    let valor = input.value;

    if (campo === 'cdConta') {
      valor = valor.replace(/\D/g, '').slice(0, 6);
      input.value = valor;
    }

    this.page.set(0);

    this.filtroModel.update(model => ({
      ...model,
      [campo]: valor
    }));
  }

  protected abrirModalCadastrar(): void {
    if (this.dialogCadastrar) {
      this.dialogCadastrar.abrir();
    }
  }

   protected abrirModalDetalhar(id: number): void {
    if (this.dialogDetalhar) {
      this.dialogDetalhar.abrir(id);
    }
  }

  protected onPlanoContasCadastrada(nomeConta: string): void {
    this.mensagemSucessoModal.set(`A conta "${nomeConta}" foi cadastrada com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onPlanoContasAtualizada(nomeConta: string): void {
    this.mensagemSucessoModal.set(`A conta "${nomeConta}" foi atualizada com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onPlanoContasExcluida(nomeConta: string): void {
    this.mensagemSucessoModal.set(`A conta "${nomeConta}" foi excluída com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected fecharModalSucesso(): void {
    this.successModal?.fechar();
    this.mensagemSucessoModal.set('');
  }

  protected recarregarLista(): void {
    this.triggerReload.update(v => v + 1);
  }

  protected mudarPagina(novaPagina: number): void {
    if (novaPagina >= 0 && novaPagina < this.totalPages()) {
      this.page.set(novaPagina);
    }
  }

  protected mudarTamanho(event: Event): void {
    const novoTamanho = Number((event.target as HTMLSelectElement).value);
    this.size.set(novoTamanho);
    this.page.set(0);
  }

  protected alternarOrdenacao(campo: CampoOrdenacao): void {
    if (this.sortField() === campo) {
      this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(campo);
      this.sortDirection.set('asc');
    }
    this.page.set(0);
  }

}
