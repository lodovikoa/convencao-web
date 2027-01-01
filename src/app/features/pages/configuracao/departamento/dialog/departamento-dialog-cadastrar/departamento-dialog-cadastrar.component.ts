import { ChangeDetectionStrategy, Component, ElementRef, inject, OnInit, output, signal, ViewChild } from '@angular/core';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { Departamento } from '@shared/interfaces/configuracao/departamento';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { DepartamentoService } from '@shared/services/configuracao/departamento.service';

interface DepartamentoCadastroModel {
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: string;
}

interface DepartamentoCadastroPayload {
  dsReduzido: string;
  dsDepartamento: string;
  convencaoId: number | null;
}

@Component({
  selector: 'app-departamento-dialog-cadastrar',
  imports: [FormField],
  templateUrl: './departamento-dialog-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentoDialogCadastrarComponent implements OnInit {
  private readonly departamentoService = inject(DepartamentoService);
  private readonly convencaoService = inject(ConvencaoService);

  @ViewChild('modalCadastro') private readonly modalCadastroRef!: ElementRef<HTMLDialogElement>;

  public readonly salvo = output<string>();

  protected readonly convencaos = signal<Convencao[]>([]);
  protected readonly isLoading = signal<boolean>(false);

  protected readonly formModel = signal<DepartamentoCadastroModel>({
    dsReduzido: '',
    dsDepartamento: '',
    convencaoId: '',
  });

  protected readonly departamentoForm = form(this.formModel, (schema) => {
    required(schema.dsReduzido, { message: 'O nome reduzido é obrigatório.' });
    maxLength(schema.dsReduzido, 20, {
      message: 'O nome reduzido deve ter no máximo 20 caracteres.',
    });

    required(schema.dsDepartamento, { message: 'O nome do departamento é obrigatório.' });
    maxLength(schema.dsDepartamento, 100, {
      message: 'O nome do departamento deve ter no máximo 100 caracteres.',
    });

    required(schema.convencaoId, { message: 'A convenção é obrigatória.' });
  });

  public ngOnInit(): void {
    this.carregarConvencaos();
  }

  private carregarConvencaos(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => this.convencaos.set(lista),
      error: () => {},
    });
  }

  public abrir(): void {
    this.resetForm();
    if (this.modalCadastroRef?.nativeElement) {
      this.modalCadastroRef.nativeElement.showModal();
    }
  }

  public fechar(): void {
    if (this.modalCadastroRef?.nativeElement) {
      this.modalCadastroRef.nativeElement.close();
    }
  }

  protected onSave(): void {
    if (this.departamentoForm().invalid() || this.isLoading()) return;

    this.isLoading.set(true);
    const dados = this.formModel();
    const nomeReduzido = dados.dsReduzido.trim();
    const convencaoIdNumero = dados.convencaoId !== '' ? Number(dados.convencaoId) : null;

    const payload: DepartamentoCadastroPayload = {
      dsReduzido: nomeReduzido,
      dsDepartamento: dados.dsDepartamento.trim(),
      convencaoId: convencaoIdNumero,
    };

    this.departamentoService.cadastrarDepartamento(payload as Partial<Departamento>).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.resetForm();
        this.salvo.emit(nomeReduzido);
        this.fechar();
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar();
  }

  private resetForm(): void {
    this.formModel.set({
      dsReduzido: '',
      dsDepartamento: '',
      convencaoId: '',
    });
    this.departamentoForm().reset();
  }
}
