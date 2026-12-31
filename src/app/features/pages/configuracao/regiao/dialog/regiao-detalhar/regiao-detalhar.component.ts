import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal, OnInit } from '@angular/core';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { Regiao, RegiaoCadastroPayload, RegiaoDetalheFormModel } from '@shared/interfaces/configuracao/regiao';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { RegiaoService } from '@shared/services/configuracao/regiao.service';

@Component({
  selector: 'app-regiao-detalhar',
  imports: [ FormField ],
  templateUrl: './regiao-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './regiao-detalhar.component.scss',
})
export class RegiaoDetalharComponent implements OnInit {

  private readonly regiaoService = inject(RegiaoService);
  private readonly convencaoService = inject(ConvencaoService);

  @ViewChild('dialogElement') private readonly dialogRef!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmDialogElement') private readonly confirmDialogElementRef!: ElementRef<HTMLDialogElement>;

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly loading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly regiaoId = signal<number | null>(null);
  protected readonly regiaoCompleta = signal<Regiao | null>(null);
  protected readonly convencaos = signal<Convencao[]>([]);

  // Permissões
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  protected readonly temPermissaoEditar = this.botaoPermissao.permissaoSignal('regiao', 'editar');
  protected readonly temPermissaoExcluir = this.botaoPermissao.permissaoSignal('regiao', 'excluir');

  protected readonly formModel = signal<RegiaoDetalheFormModel>({
    dsRegiao: '',
    convencaoId: '',
  });

  protected readonly regiaoForm = form(this.formModel, (schema) => {
    required(schema.dsRegiao, { message: 'Regiao é de preenchimento obrigatório' });
    maxLength(schema.dsRegiao, 40, { message: 'Região pode ter no máximo 40 caracteres' });
    disabled(schema.dsRegiao, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.convencaoId, { message: 'Convenção é obrigatória' });
    disabled(schema.convencaoId, { when: () => !this.isEditing() || !this.temPermissaoEditar() });
  });

  ngOnInit(): void {
    this.carregarConvencoes();
  }

  private carregarConvencoes(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => this.convencaos.set(lista),
      error: () => {},
    });
  }

  private mapearRegiaoParaForm(regiao: Regiao | null): RegiaoDetalheFormModel {
    return {
      dsRegiao: regiao?.dsRegiao ?? '',
      convencaoId: regiao?.convencao?.id !== undefined && regiao.convencao?.id !== null ? String(regiao.convencao.id) : '',
    }
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.loading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  public abrir(id: number): void {
    this.regiaoId.set(id);
    this.isEditing.set(false);
    this.loading.set(true);
    this.dialogRef?.nativeElement.showModal();
    this.carregarDados(id);
  }

  private carregarDados(id: number): void {
    this.regiaoService.buscarPorId(id).subscribe({
      next: (list) => {
        this.regiaoCompleta.set(list);
        this.formModel.set(this.mapearRegiaoParaForm(list));
        this.loading.set(false);
      },
      error: () =>  this.loading.set(false),
    });
  }

  protected fechar(): void {
    this.dialogRef?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    if(!this.temPermissaoEditar()) return;
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set(this.mapearRegiaoParaForm(this.regiaoCompleta()));
    this.isEditing.set(false);
  }

  protected salvarAlteracoes(): void {
    if(!this.temPermissaoEditar() || !this.regiaoForm().valid() || !this.regiaoCompleta()) return;

    this.loading.set(true);
    const model = this.formModel();
    const original = this.regiaoCompleta()!;
    const nomeRegiao = model.dsRegiao.trim();
    const convencaoIdNumero = model.convencaoId !== '' ? Number(model.convencaoId) : null;

    const payload: RegiaoCadastroPayload & { id: number } = {
      id: original.id,
      dsRegiao: nomeRegiao,
      convencaoId: convencaoIdNumero,
    };

    this.regiaoService.editar(payload as any).subscribe({
      next: () => this.finalizarOperacao(this.atualizado, nomeRegiao),
      error: () => this.loading.set(false),
    });
  }

  protected abrirModalConfirmarExclusao(): void {
    if(!this.temPermissaoExcluir()) return;
    this.confirmDialogElementRef?.nativeElement.showModal();
  }

  protected fecharModalConfirmarExclusao(): void {
    this.confirmDialogElementRef?.nativeElement.close();
  }

  protected confirmarExclusao(): void {
    if(!this.temPermissaoExcluir()) return;
    const id = this.regiaoId();
    const nome = this.regiaoCompleta()?.dsRegiao ?? '';
    if(!id) return;

    this.fecharModalConfirmarExclusao();
    this.loading.set(true);

    this.regiaoService.excluir(id).subscribe({
      next: () => this.finalizarOperacao(this.excluido, nome),
      error: () => this.loading.set(false),
    });
  }

  private resetForm(): void {
    this.formModel.set({
      dsRegiao: '',
      convencaoId: '',
    });
    this.isEditing.set(false);
    this.regiaoId.set(null);
    this.regiaoCompleta.set(null);
    this.regiaoForm().reset();
  }

}
