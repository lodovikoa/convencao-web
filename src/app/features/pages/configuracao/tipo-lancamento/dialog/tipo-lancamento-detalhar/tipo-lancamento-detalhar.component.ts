import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal, OnInit, effect, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { MoedaBrDirective } from '@shared/directives/moeda-br.directive';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { PlanoContas } from '@shared/interfaces/configuracao/plano-contas';
import { TipoLancamento, TipoLancamentoCadastroPayload, TipoLancamentoDetalheFormModel } from '@shared/interfaces/configuracao/tipo-lancamento';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { PlanoContasService } from '@shared/services/configuracao/plano-contas.service';
import { TipoLancamentoService } from '@shared/services/configuracao/tipo-lancamento.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-tipo-lancamento-detalhar',
  imports: [FormField, MoedaBrDirective],
  templateUrl: './tipo-lancamento-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tipo-lancamento-detalhar.component.scss',
})
export class TipoLancamentoDetalharComponent implements OnInit {
  private readonly tipoLancamentoService = inject(TipoLancamentoService);
  private readonly convencaoService = inject(ConvencaoService);
  private readonly planoContasService = inject(PlanoContasService);
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('dialogElement') private readonly dialogRef!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmDialogElement') private readonly confirmDialogElementRef!: ElementRef<HTMLDialogElement>;

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly loading = signal<boolean>(false);
  protected readonly isLoadingContas = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly tipoLancamentoId = signal<number | null>(null);
  protected readonly tipoContaCompleta = signal<TipoLancamento | null>(null);
  protected readonly convencaos = signal<Convencao[]>([]);
  protected readonly planoContas = signal<PlanoContas[]>([]);

  protected readonly temPermissaoEditar = this.botaoPermissao.permissaoSignal('tipoLancamento', 'editar');
  protected readonly temPermissaoExcluir = this.botaoPermissao.permissaoSignal('tipoLancamento', 'excluir');

  protected readonly formModel = signal<TipoLancamentoDetalheFormModel>({
    dsTipoLancamento: '',
    vlTipoLancamento: 'R$ 0,00',
    convencaoId: '',
    planoContasId: '',
  });

  protected readonly tipoLancamentoForm = form(this.formModel, (schema) => {
    required(schema.dsTipoLancamento, { message: 'Nome do tipo de lançamento é obrigatório' });
    maxLength(schema.dsTipoLancamento, 40, { message: 'Tipo de Lançamento deve ter no máximo 40 caracteres' });
    disabled(schema.dsTipoLancamento, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    disabled(schema.vlTipoLancamento, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.convencaoId, { message: 'Convenção é de preenchimento obrigatório' });
    disabled(schema.convencaoId, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.planoContasId, { message: 'Conta associada é de preenchimento obrigatório' });
    disabled(schema.planoContasId, { when: () => !this.isEditing() || !this.temPermissaoEditar() });
  });

  private ultimoConvencaoIdCarregado: string | null = null;

  constructor() {
    effect(() => {
      const convencaoId = String(this.formModel().convencaoId ?? '');
      if (convencaoId === this.ultimoConvencaoIdCarregado) return;
      this.ultimoConvencaoIdCarregado = convencaoId;

      this.planoContas.set([]);

      if (!convencaoId) return;
      const idNumero = Number(convencaoId);
      if (Number.isNaN(idNumero) || idNumero <= 0) return;
      this.buscarPlanoContasPorConvencao(idNumero);
    });
  }

  public ngOnInit(): void {
    this.carregarConvencoes();
  }

  private carregarConvencoes(): void {
    this.convencaoService.listarConvencao()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => this.convencaos.set(lista),
        error: (err) => console.error('Erro ao carregar convenções para alimentar combobox:', err),
      });
  }

  private buscarPlanoContasPorConvencao(convencaoId: number): void {
    this.isLoadingContas.set(true);
    this.planoContasService.listarPorConvencao(convencaoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingContas.set(false))
      )
      .subscribe({
        next: (lista) => this.planoContas.set(lista),
        error: (err) => {
          console.error('Erro ao carregar Plano de Contas por Convenção:', err);
          this.planoContas.set([]);
        },
      });
  }

  protected onConvencaoChange(): void {
    this.formModel.update((atual) => ({ ...atual, planoContasId: '' }));
  }

  protected onValorFormatadoChange(valorFormatado: string): void {
    this.formModel.update((atual) => ({ ...atual, vlTipoLancamento: valorFormatado }));
  }

  private formatarMoedaBrInicial(valor: string | number | null | undefined): string {
    if (valor === null || valor === undefined || valor === '') return 'R$ 0,00';
    const numero = typeof valor === 'number' ? valor : Number(String(valor).replace(',', '.'));
    if (Number.isNaN(numero)) return String(valor);
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  private parseMoedaBrParaNumero(valorFormatado: string): number | null {
    const digitos = valorFormatado.replace(/\D/g, '');
    if (!digitos) return null;
    return Number(digitos) / 100;
  }

  public abrir(id: number): void {
    this.ultimoConvencaoIdCarregado = null;
    this.planoContas.set([]);
    this.tipoLancamentoId.set(id);
    this.isEditing.set(false);
    this.loading.set(true);
    this.dialogRef?.nativeElement.showModal();
    this.carregarDados(id);
  }

  private carregarDados(id: number): void {
    this.loading.set(true);
    this.tipoLancamentoService.buscarPorId(id).subscribe({
      next: (item) => {
        this.tipoContaCompleta.set(item);
        const mapped = this.mapearTipoLancamentoParaForm(item);
        this.ultimoConvencaoIdCarregado = mapped.convencaoId || null;
        this.formModel.set(mapped);

        if (mapped.convencaoId) {
          this.buscarPlanoContasPorConvencao(Number(mapped.convencaoId));
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao buscar dados do Tipo de Lançamento:', err);
        this.loading.set(false);
      },
    });
  }

  private mapearTipoLancamentoParaForm(tipoLanc: TipoLancamento | null): TipoLancamentoDetalheFormModel {
    return {
      dsTipoLancamento: tipoLanc?.dsTipoLancamento ?? '',
      vlTipoLancamento: this.formatarMoedaBrInicial(tipoLanc?.vlTipoLancamento),
      convencaoId: tipoLanc?.convencao?.id !== undefined && tipoLanc?.convencao?.id !== null ? String(tipoLanc.convencao.id) : '',
      planoContasId: tipoLanc?.planoContas?.id !== undefined && tipoLanc?.planoContas?.id !== null ? String(tipoLanc.planoContas.id) : '',
    };
  }

  protected fechar(): void {
    this.dialogRef?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    if (!this.temPermissaoEditar()) return;
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    const mapped = this.mapearTipoLancamentoParaForm(this.tipoContaCompleta());
    this.ultimoConvencaoIdCarregado = mapped.convencaoId || null;
    this.formModel.set(mapped);
    if (mapped.convencaoId) {
      this.buscarPlanoContasPorConvencao(Number(mapped.convencaoId));
    }
    this.isEditing.set(false);
  }

  protected salvarAlteracoes(): void {
    if (!this.temPermissaoEditar() || !this.tipoLancamentoForm().valid() || !this.tipoContaCompleta()) return;

    this.loading.set(true);
    const model = this.formModel();
    const original = this.tipoContaCompleta()!;
    const nomeTipoLanc = model.dsTipoLancamento.trim();

    const payload: TipoLancamentoCadastroPayload & { id: number } = {
      id: original.id,
      dsTipoLancamento: nomeTipoLanc,
      vlTipoLancamento: this.parseMoedaBrParaNumero(model.vlTipoLancamento),
      convencaoId: model.convencaoId !== '' ? Number(model.convencaoId) : null,
      planoContasId: model.planoContasId !== '' ? Number(model.planoContasId) : null,
    };

    this.tipoLancamentoService.editar(payload as any).subscribe({
      next: () => this.finalizarOperacao(this.atualizado, nomeTipoLanc),
      error: (err) => {
        console.error('Erro ao atualizar Tipo de Lançamento:', err);
        this.loading.set(false);
      },
    });
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.loading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  protected abrirModalConfirmarExclusao(): void {
    if (!this.temPermissaoExcluir()) return;
    this.confirmDialogElementRef?.nativeElement.showModal();
  }

  protected fecharModalConfirmarExclusao(): void {
    this.confirmDialogElementRef?.nativeElement.close();
  }

  protected confirmarExclusao(): void {
    if (!this.temPermissaoExcluir()) return;
    const id = this.tipoLancamentoId();
    const nome = this.tipoContaCompleta()?.dsTipoLancamento ?? '';
    if (!id) return;

    this.fecharModalConfirmarExclusao();
    this.loading.set(true);

    this.tipoLancamentoService.excluir(id).subscribe({
      next: () => this.finalizarOperacao(this.excluido, nome),
      error: (err) => {
        console.error('Erro ao excluir Tipo de Lançamento:', err);
        this.loading.set(false);
      },
    });
  }

  private resetForm(): void {
    this.ultimoConvencaoIdCarregado = null;
    this.planoContas.set([]);
    this.formModel.set({
      dsTipoLancamento: '',
      vlTipoLancamento: 'R$ 0,00',
      convencaoId: '',
      planoContasId: '',
    });
    this.isEditing.set(false);
    this.tipoLancamentoId.set(null);
    this.tipoContaCompleta.set(null);
    this.tipoLancamentoForm().reset();
  }
}
