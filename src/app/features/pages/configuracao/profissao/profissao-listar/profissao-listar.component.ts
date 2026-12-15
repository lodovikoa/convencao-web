import { Component, inject, ChangeDetectionStrategy, ViewChild, signal, computed, effect, ElementRef } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FiltroProfissaoModel, Profissao } from '@shared/interfaces/configuracao/profissao';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { ProfissaoService } from '@shared/services/configuracao/profissao.service';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { provideNgxMask, NgxMaskPipe } from 'ngx-mask';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ProfissaoCadastrarComponent } from '../dialog/profissao-cadastrar/profissao-cadastrar.component';

export type CampoOrdenacao = 'dsDescricao' | 'dsCBO';
export type DirecaoOrdenacao = 'asc' | 'desc';

@Component({
  selector: 'app-profissao-listar',
  imports: [ NgxMaskPipe, SuccessModalComponent, ProfissaoCadastrarComponent],
  // imports: [NgxMaskDirective, SuccessModalComponent, ProfissaoCadastrarComponent, ProfissaoDetalharComponent, SuccessModalComponent],
  providers: [provideNgxMask()],
  templateUrl: './profissao-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './profissao-listar.component.scss',
})
export class ProfissaoListarComponent {

  // Estado reativo de ordenação (padrão: dsDescricao ASC)
  protected readonly sortField = signal<CampoOrdenacao>('dsDescricao');
  protected readonly sortDirection = signal<DirecaoOrdenacao>('asc');

  protected readonly sortParam = computed(() => `${this.sortField()},${this.sortDirection()}`);

  private readonly profissaoService = inject(ProfissaoService);

 // @ViewChild('dialogCadastrar') protected readonly dialogCadastrar!: ElementRef<HTMLDialogElement>;
  @ViewChild('dialogCadastrar') protected readonly dialogCadastrar!: ProfissaoCadastrarComponent;
  @ViewChild('dialogDetalhar') protected readonly dialogDetalhar!: any; // ProfissaoDetalharComponent;
  @ViewChild('successModal') protected readonly sucessModal!: SuccessModalComponent;

  protected readonly mensagemSucessoModal = signal<string>('');

  protected readonly filtroModel = signal<FiltroProfissaoModel>({dsDescricao: '', dsCBO: ''});

  // Estados reativos de paginação e controle
  protected readonly page = signal<number>(0);
  protected readonly size = signal<number>(10);
  protected readonly loading = signal<boolean>(false);
  protected readonly triggerReload = signal<number>(0);

  // Signals com debounce aplicados sobre as propriedades do model
  protected readonly filtroDescricao = toSignal(
    toObservable(computed(() => this.filtroModel().dsDescricao)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly filtroCbo = toSignal(
    toObservable(computed(() => this.filtroModel().dsCBO)).pipe(debounceTime(1000), distinctUntilChanged()), { initialValue: '' }
  );

  protected readonly profissoes = signal<Profissao[]>([]);
  protected readonly paginaAtual = signal<RespostaPaginada<Profissao> | null>(null);

  // Computed properties para paginação e controle visual
  protected readonly totalPages = computed(() => this.paginaAtual()?.pageable.pageTotal ?? 0);
  protected readonly totalElements = computed(() => this.paginaAtual()?.pageable.elementsTotal ?? 0);
  protected readonly isFirst = computed(() => this.paginaAtual()?.pageable.pageFirst ?? 0);
  protected readonly isLast = computed(() => this.paginaAtual()?.pageable.pageLast ?? 0);

  constructor() {
    effect(() => {
      const currentPage = this.page();
      const currentSize = this.size();
      const descricao = this.filtroDescricao();
      const cbo = this.filtroCbo();
      const sort = this.sortParam();
      this.triggerReload();

      this.carregarProfissoes(currentPage, currentSize, descricao, cbo, sort);
    });
  }

  protected carregarProfissoes(page: number, size: number, descricao?: string, cbo?: string, sort: string = 'dsDescricao,asc'): void {
    this.loading.set(true);
    this.profissaoService.listar(page, size, sort, descricao, cbo).subscribe({
      next: (response) => {
        this.profissoes.set(response.content);
        this.paginaAtual.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar profissões: ', err);
        this.loading.set(false);
      }
    });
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

  // Atualizador reativo centralizado no model de filtros
  protected atualizarFiltro(campo: keyof FiltroProfissaoModel, event: Event): void {
    const input = event.target as HTMLInputElement;
    let valor = input.value;

    if (campo === 'dsCBO') {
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
    this.dialogCadastrar?.abrir();
  }

  protected abrirModalDetalhar(id: number): void {
    if(this.dialogDetalhar) {
      this.dialogDetalhar.abrir(id);
    }
  }

  protected onProfissaoCadastrada(nomeProfissao: string): void {
    this.mensagemSucessoModal.set(`A profissão "${nomeProfissao}" foi cadastrada com sucesso.`);
    this.recarregarLista();
    this.sucessModal?.abrir();
  }

  protected onProfissaoAtualizada(nomeProfissao: string): void {
    this.mensagemSucessoModal.set(`A profissão "${nomeProfissao}" foi atualizada com sucesso.`);
    this.recarregarLista();
    this.sucessModal?.abrir();
  }

  protected onProfissaoExluida(nomeProfissao: string): void {
    this.mensagemSucessoModal.set(`A profissão "${nomeProfissao}" foi excluída com sucesso.`);
    this.recarregarLista();
    this.sucessModal?.abrir();
  }

  protected fecharModalSucesso(): void {
    this.sucessModal?.fechar();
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

  protected fecharCadastrarDialog(salvo: boolean, nomeProfissao?: string): void {
    this.dialogCadastrar?.fecharModal();
    if(salvo) {
      this.onProfissaoCadastrada(nomeProfissao || 'Profissão');
    }
  }

}
