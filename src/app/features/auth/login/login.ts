import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { ThemeToggle } from '../../../shared/components/theme-toggle/theme-toggle';
import { AuthService } from '../../../core/services/auth.service';
import { NegocioService } from '../../../core/services/negocio.service';
import { environment } from '../../../../environments/environment';
import { switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, NgIcon, NgOptimizedImage, ThemeToggle],
  templateUrl: './login.html',
  styleUrls: ['../auth-shell.css'],
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly negocios = inject(NegocioService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly demo = environment.demo;
  protected readonly entrandoDemo = signal(false);

  protected readonly loading = signal(false);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly mostrarAyudaClave = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  constructor() {
    if (this.demo && new URLSearchParams(location.search).has('demo')) {
      this.entrarDemo();
    }
  }

  /** Entra a una bodega de ejemplo sin registrarse y abre su panel. */
  entrarDemo(): void {
    if (this.loading() || this.entrandoDemo()) {
      return;
    }
    this.entrandoDemo.set(true);
    this.errorMsg.set(null);
    this.negocios.limpiarSeleccion();
    this.auth
      .entrarDemo()
      .pipe(
        switchMap(() => this.negocios.listar()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lista) => {
          const bodega = lista.find((n) => n.tipoNegocio === 'BODEGA') ?? lista[0];
          if (bodega) {
            this.negocios.seleccionar(bodega);
          }
          void this.router.navigateByUrl(bodega ? '/app/dashboard' : '/negocios');
        },
        error: () => {
          this.entrandoDemo.set(false);
          this.errorMsg.set('No se pudo cargar la demostración. Revisa tu conexión e inténtalo otra vez.');
        },
      });
  }

  submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMsg.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const redirect = new URLSearchParams(location.search).get('redirect');
        void this.router.navigateByUrl(redirect || '/negocios');
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMsg.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor.'
            : (err.error?.mensaje as string) || 'Correo o contraseña incorrectos.',
        );
      },
    });
  }

  toggleShowPassword(): void {
    this.showPassword.update((v) => !v);
  }
}
