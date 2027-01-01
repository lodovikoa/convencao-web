import { ChangeDetectionStrategy, Component, ElementRef, input, output, signal, viewChild, } from '@angular/core';

export interface ConfirmDialogData {
  titulo?: string;
  mensagem?: string;
  nomeItem?: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  variante?: 'error' | 'warning';
}

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialogElement');

  readonly loading = input<boolean>(false);
  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  protected readonly dados = signal<Required<ConfirmDialogData>>({
    titulo: 'Confirmar Exclusão',
    mensagem: 'Tem certeza de que deseja excluir o registro',
    nomeItem: '',
    textoConfirmar: 'Excluir',
    textoCancelar: 'Cancelar',
    variante: 'error',
  });

  public abrir(data: ConfirmDialogData = {}): void {
    this.dados.set({
      titulo: data.titulo ?? 'Confirmar Exclusão',
      mensagem: data.mensagem ?? 'Tem certeza de que deseja excluir o registro',
      nomeItem: data.nomeItem ?? '',
      textoConfirmar: data.textoConfirmar ?? 'Excluir',
      textoCancelar: data.textoCancelar ?? 'Cancelar',
      variante: data.variante ?? 'error',
    });

    this.dialogRef().nativeElement.showModal();
  }

  public fechar(): void {
    this.dialogRef().nativeElement.close();
  }

  protected onCancelar(): void {
    this.fechar();
    this.cancelado.emit();
  }

  protected onConfirmar(): void {
    this.confirmado.emit();
  }
}
