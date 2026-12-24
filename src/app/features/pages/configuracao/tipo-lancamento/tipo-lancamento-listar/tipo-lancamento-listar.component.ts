import { Component, ChangeDetectionStrategy, inject, ViewChild, signal, computed, InjectionToken, effect } from '@angular/core';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { TipoLancamentoService } from '@shared/services/configuracao/tipo-lancamento.service';
import { TipoLancamentoCadastrarComponent } from '../dialog/tipo-lancamento-cadastrar/tipo-lancamento-cadastrar.component';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { FiltroTipoLancamentoModel, TipoLancamento } from '@shared/interfaces/configuracao/tipo-lancamento';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { TipoLancamentoAlterarComponent } from '../dialog/tipo-lancamento-alterar/tipo-lancamento-alterar.component';
import { CurrencyPipe } from '@angular/common';

type CampoOrdenacao = 'dsTipoLancamento' | 'vlTipoLancamento' | 'planoContas.dsConta' ;
type DirecaoOrdenacao = 'asc'| 'desc';

@Component({
  selector: 'app-tipo-lancamento-listar',
  imports: [SuccessModalComponent, CurrencyPipe, TipoLancamentoCadastrarComponent, TipoLancamentoAlterarComponent],
  templateUrl: './tipo-lancamento-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tipo-lancamento-listar.component.scss',
})
export class TipoLancamentoListarComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  protected readonly temPermissaoCadastrar = this.botaoPermissao.permissaoSignal('tipoLancamento', 'cadastrar');

  private readonly tipoLancamentoService = inject(TipoLancamentoService);
  @ViewChild('dialogCadastrar') protected readonly dialogCadastrar!: TipoLancamentoCadastrarComponent;
  // @ViewChild('dialogDetalhar') protected readonly dialogDetalhar!: TipoLancamentoDetalharComponent;
  @ViewChild('successModal') protected readonly successModal!: SuccessModalComponent;

  // Estado reativo de ordenação
  protected readonly sortField = signal<CampoOrdenacao>('dsTipoLancamento');
  protected readonly sortDirection = signal<DirecaoOrdenacao>('asc');
  protected readonly sortParam = computed(() => `${this.sortField()},${this.sortDirection()}`);

  protected readonly mensagemSucessoModal = signal<string>('');

  //Modelo reativo utilizando Signal puro
  protected readonly filtroModel = signal<FiltroTipoLancamentoModel>({
    dsTipoLancamento: '',
    vlTipoLancamento: null,
    dsConta: ''
  });

  //Estados reativos da paginação e controles
  protected readonly page = signal<number>(0);
  protected readonly size = signal<number>(10);
  protected readonly loading = signal<boolean>(false);
  protected readonly triggerReload = signal<number>(0);

  // Signal com debounce aplicados sobre as propriedades do model
  protected readonly filtroTpLancamento = toSignal(
    toObservable(computed(() => this.filtroModel().dsTipoLancamento)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly filtroVlTpLancamento = toSignal(
    toObservable(computed(() => this.filtroModel().vlTipoLancamento)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: null }
  );

  protected readonly filtroDsConta = toSignal(
    toObservable(computed(() => this.filtroModel().dsConta)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly tiposLancamentos = signal<TipoLancamento[]>([]);
  protected paginaAtual = signal<RespostaPaginada<TipoLancamento> | null>(null);

  // Computed propriedades para paginacao e controle visual
  protected readonly totalPages    = computed(() => this.paginaAtual()?.pageable.pageTotal ?? 0);
  protected readonly totalElements = computed(() => this.paginaAtual()?.pageable.elementsTotal ?? 0);
  protected readonly isFirst       = computed(() => this.paginaAtual()?.pageable.pageFirst ?? 0);
  protected readonly isLast        = computed(() => this.paginaAtual()?.pageable.pageLast ?? 0);

  constructor() {
    effect(() => {
      const currentPage = this.page();
      const currentSize = this.size();
      const tpLancamento = this.filtroTpLancamento();
      const vlTpLancamento = this.filtroVlTpLancamento();
      const dsConta = this.filtroDsConta();
      const sort = this.sortParam();
      this.triggerReload();

      this.carregarTiposLancamento(currentPage, currentSize, tpLancamento, vlTpLancamento, dsConta, sort);
    });
  }

  protected carregarTiposLancamento(page: number, size: number, tpLancamento?: string, vlTpLancamento?: number | null, dsConta?: string, sort: string = 'dsTipoLancamento,asc')  {
    this.loading.set(true);
    this.tipoLancamentoService.listarPaginado(page, size, tpLancamento, vlTpLancamento, dsConta, sort).subscribe({
      next: (response) => {
        this.tiposLancamentos.set(response.content);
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
  protected atualizarFiltros(campo: keyof FiltroTipoLancamentoModel, event: Event): void {
    const input = event.target as HTMLInputElement;
    let valor = input.value;

    if(campo === 'vlTipoLancamento') {
      // verificar necessidade de conversao
    }

    this.page.set(0);

    this.filtroModel.update(model => ({
      ...model,
      [campo]: valor,
    }));
  }

  protected abrirModalCadastrar(): void {
    if(this.dialogCadastrar) {
   //   this.dialogCadastrar.abrir();
    }
  }

  protected abrirModalDetalhar(id:number): void {
    // if(this.dialogDetalhar) {
    //   this.dialogDetalhar.abrir(id);
    // }
  }

  protected onTipoLancamentosCadastrado(nomeTpLancamento: string): void {
    this.mensagemSucessoModal.set(`O tipo de lançamento "${nomeTpLancamento}" foi cadastrado com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onTipoLancamentoAtualizado(nomeTpLancamento: string) {
    this.mensagemSucessoModal.set(`O tipo de lançamento "${nomeTpLancamento}" foi atualizado com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onTipoLancamentoExcluido(nomeTpLancamento: string): void {
    this.mensagemSucessoModal.set(`O tipo de lançamento "${nomeTpLancamento}" foi escluido com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected fecharModalSucesso(): void {
    this.successModal?.fechar();
    this.mensagemSucessoModal.set('');
  }

  protected recarregarLista(): void {
    this.triggerReload.update(v => v+1);
  }

  protected mudarPagina(novaPagina: number): void {
    if(novaPagina >= 0 && novaPagina < this.totalPages()) {
      this.page.set(novaPagina);
    }
  }

  protected mudarTamanho(event: Event): void {
    const novoTamanho = Number((event.target as HTMLSelectElement).value);
    this.size.set(novoTamanho);
    this.page.set(0);
  }

  protected alternarOrdenacao(campo: CampoOrdenacao): void {
    if(this.sortField() === campo) {
      this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(campo);
      this.sortDirection.set('asc');
    }
    this.page.set(0);
  }
}
