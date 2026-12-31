import { Component, ChangeDetectionStrategy, inject, ViewChild, signal, computed, effect, model } from '@angular/core';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { RegiaoService } from '../../../../../shared/services/configuracao/regiao.service';
import { RegiaoCadastrarComponent } from '../dialog/regiao-cadastrar/regiao-cadastrar.component';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { FiltroRegiaoModel, Regiao } from '../../../../../shared/interfaces/configuracao/regiao';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { RegiaoDetalharComponent } from '../dialog/regiao-detalhar/regiao-detalhar.component';

type CampoOrdenacao = 'dsRegiao';
type DirecaoOrdenacao = 'asc' | 'desc';

@Component({
  selector: 'app-regiao-listar',
  imports: [ SuccessModalComponent, RegiaoCadastrarComponent, RegiaoDetalharComponent  ],
  templateUrl: './regiao-listar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './regiao-listar.component.scss',
})
export class RegiaoListarComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  protected readonly temPermissaoListar    = this.botaoPermissao.permissaoSignal('regiao', 'listar');
  protected readonly temPermissaoCadastrar =  this.botaoPermissao.permissaoSignal('regiao','cadastrar');

  private readonly regiaoService = inject(RegiaoService);
  @ViewChild('dialogCadastrar') protected readonly dialogCadastrar!: RegiaoCadastrarComponent;
  @ViewChild('dialogDetalhar') protected readonly dialogDetalhar!: RegiaoDetalharComponent;
  @ViewChild('successModal') protected readonly successModal!: SuccessModalComponent;

  //Estado de Ordenaçao
  protected readonly sortField = signal<CampoOrdenacao>('dsRegiao');
  protected readonly sortDirection = signal<DirecaoOrdenacao>('asc');
  protected readonly sortParam = computed(() => `${this.sortField()},${this.sortDirection()}`);

  protected readonly mensagemSucessoModal = signal<string>('');

  //Modelo reativo utilizando Signal puro
  protected readonly filtroModel = signal<FiltroRegiaoModel>({
    dsRegiao: '',
  });

  //Estados reativos da paginação e controles
  protected readonly page = signal<number>(0);
  protected readonly size = signal<number>(10);
  protected readonly loading = signal<boolean>(false);
  protected readonly triggerReload = signal<number>(0);

  //Signal com debounce aplicados sobre as propriedades do model
  protected readonly filtroDsRegiao = toSignal(
    toObservable(computed(() => this.filtroModel().dsRegiao)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly regioes = signal<Regiao[]>([]);
  protected readonly paginaAtual = signal<RespostaPaginada<Regiao> | null>(null);

  // Computed propriedades para paginacao e controle visual
  protected readonly totalPages    = computed(() => this.paginaAtual()?.pageable.pageTotal ?? 0);
  protected readonly totalElements = computed(() => this.paginaAtual()?.pageable.elementsTotal ?? 0);
  protected readonly isFirst       = computed(() => this.paginaAtual()?.pageable.pageFirst ?? true);
  protected readonly isLast        = computed(() => this.paginaAtual()?.pageable.pageLast ?? true);

  constructor() {
    effect(() => {
      const currentPage = this.page();
      const currentSize = this.size();
      const dsRegiao = this.filtroDsRegiao();
      const sort = this.sortParam();
      this.triggerReload();
      this.carregarRegioes(currentPage, currentSize, dsRegiao, sort);
    });
  }

  protected carregarRegioes(page: number, size: number, dsRegiao?: string, sort: string = 'dsRegiao,asc') {
    this.loading.set(true);
    this.regiaoService.listarPaginado(page, size, dsRegiao, sort).subscribe({
      next: (response) => {
        this.regioes.set(response.content);
        this.paginaAtual.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  //Atualizado reativo centralizado do model de filtros
  protected atualizarFiltros(campo: keyof FiltroRegiaoModel, event: Event): void {
    const input = event.target as HTMLInputElement;
    let valor = input.value;

    this.page.set(0);
    this.filtroModel.update(movdel => ({
      ...model,
      [campo]: valor,
    }));
  }

  protected abrirModalCadastrar(): void {
    if(this.dialogCadastrar) {
      this.dialogCadastrar.abrir();
    }
  }

  protected abrirModalDetalhar(id: number): void {
    if(this.dialogDetalhar) {
      this.dialogDetalhar.abrir(id);
    }
  }

  protected onRegiaoCadastrada(nomeRegiao: string): void {
    this.mensagemSucessoModal.set(`A Região "${nomeRegiao}" foi cadastrada com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onRegiaoAtualizada(nomeRegiao: string): void {
    this.mensagemSucessoModal.set(`A Região "${nomeRegiao}" foi atualizada com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected onRegiaoExcluida(nomeRegiao: string): void {
    this.mensagemSucessoModal.set(`A Região "${nomeRegiao}" foi excluida com sucesso.`);
    this.recarregarLista();
    this.successModal?.abrir();
  }

  protected fecharModalSucesso(): void {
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
      this.sortDirection.update((dir) => (dir === 'asc' ? 'desc': 'asc'));
    } else {
      this.sortField.set(campo);
      this.sortDirection.set('asc');
    }
    this.page.set(0);
  }
}
