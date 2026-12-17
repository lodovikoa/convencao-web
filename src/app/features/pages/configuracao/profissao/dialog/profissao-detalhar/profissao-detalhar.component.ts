import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal, effect } from '@angular/core';
import { disabled, form, maxLength, required, FormField, minLength } from '@angular/forms/signals';
import { Profissao } from '@shared/interfaces/configuracao/profissao';
import { ProfissaoService } from '@shared/services/configuracao/profissao.service';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';

interface ProfissaoFormModel{
  dsDescricao: string;
  dsCBO: string;
}

@Component({
  selector: 'app-profissao-detalhar',
  imports: [NgxMaskDirective, FormField],
  providers: [ provideNgxMask() ],
  templateUrl: './profissao-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './profissao-detalhar.component.scss',
})
export class ProfissaoDetalharComponent {
  private readonly profissaoService = inject(ProfissaoService);

  @ViewChild('dialogElement') private readonly dialogRef!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmDialogElement') private readonly confirmDialogElementRef!: ElementRef<HTMLDialogElement>;

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly loading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly profissaoId = signal<number | null>(null);
  protected readonly profissaoCompleta = signal<Profissao | null>(null);

  // Modelo de dados reativo com signal
  protected readonly formModel = signal<ProfissaoFormModel>({
    dsDescricao: '',
    dsCBO: '',
  });

  // Instância oficial do Siganl Form com Schema, validações e controle dinâmico de desativação
  protected readonly profissaoForm = form(this.formModel, (schema) => {
    required(schema.dsDescricao, { message: 'Nome da profissão é obrigatório.' });
    maxLength(schema.dsDescricao, 150, { message: 'Profissão deve ter no máximo 150 caracteres' });
    disabled(schema.dsDescricao, { when: () => !this.isEditing() });

    minLength(schema.dsCBO, 6, { message: 'CBO deve ter exatamente 6 caracteres numéricos.'});
    disabled(schema.dsCBO, { when: () => !this.isEditing() });
  });

  private mapearProfissaoParaForm(profissao: Profissao | null): ProfissaoFormModel {
    return {
      dsDescricao: profissao?.dsDescricao ?? '',
      dsCBO: (profissao?.dsCBO ?? '').replace(/\D/g, '').slice(0,6),
    };
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.loading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  constructor() {
    effect(() => {
      const profissao = this.profissaoCompleta();
      if(profissao) {
        this.formModel.set(this.mapearProfissaoParaForm(profissao));
      }
    });
  }


  public abrir(id: number): void {
    this.profissaoId.set(id);
    this.isEditing.set(false);
    this.loading.set(true);
    this.dialogRef?.nativeElement.showModal();
    this.carregarDados(id);
  }

  private carregarDados(id: number): void {
    this.profissaoService.buscarPorId(id).subscribe({
      next: (profissao) => {
        this.profissaoCompleta.set(profissao);
        this.formModel.set(this.mapearProfissaoParaForm(profissao));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao buscar dados da profissão: ', err);
        this.loading.set(false);
      }
    });
  }

  protected fechar(): void {
    this.dialogRef?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set(this.mapearProfissaoParaForm(this.profissaoCompleta()));
    this.isEditing.set(false);
  }

  protected salvarAlteracoes(): void {
    if(!this.profissaoForm().valid() || !this.profissaoCompleta()) return;

    this.loading.set(true);
    const model = this.formModel();
    const original = this.profissaoCompleta()!;
    const nomeProfissao = model.dsDescricao.trim();

    const cboLimpo = (model.dsCBO ?? '').replace(/\D/g, '').slice(0, 6);

    const profissaoParaAtualizar: any = {
      id: original.id,
      dsDescricao: model.dsDescricao.trim(),
      dsCBO: cboLimpo ? cboLimpo : undefined,
    };
    this.profissaoService.editar(profissaoParaAtualizar).subscribe({
      next: () => {
        this.finalizarOperacao(this.atualizado, nomeProfissao);
      },
      error: (err) => {
        console.error('Erro ao atualizar profissão:', err);
        this.loading.set(false);
      }
    });
  }

  protected abrirModalConfirmarExclusao(): void {
    this.confirmDialogElementRef?.nativeElement.showModal();
  }

  protected fecharModalConfirmarExclusao(): void {
    this.confirmDialogElementRef?.nativeElement.close();
  }

  protected confirmarExclusao(): void {
    const id = this.profissaoId();
    const nome = this.profissaoCompleta()?.dsDescricao ?? '';
    if(!id) return;

    this.fecharModalConfirmarExclusao();
    this.loading.set(true);

    this.profissaoService.excluir(id).subscribe({
      next: () => {
        this.finalizarOperacao(this.excluido, nome);
      },
      error: (err) => {
        console.error('Erro ao excluir profissão: ', err);
        this.loading.set(false);
      }
    });
  }

  private resetForm(): void {
    this.formModel.set({
      dsDescricao: '',
      dsCBO: '',
    });
    this.isEditing.set(false);
    this.profissaoId.set(null);
    this.profissaoCompleta.set(null);
    this.profissaoForm().reset();
  }
}
