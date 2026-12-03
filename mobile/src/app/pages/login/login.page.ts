import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import type { NgForm } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonInput,
  IonTitle,
  IonToast,
  IonToolbar,
  LoadingController,
  NavController,
  ToastController,
} from '@ionic/angular';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  imports: [
    FormsModule,
    RouterLink,
    IonButton,
    IonCard,
    IonCardContent,
    IonContent,
    IonHeader,
    IonInput,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class LoginPage {
  correo = '';
  password = '';
  cargando = false;
  error = '';

  private cambios = inject(ChangeDetectorRef);
  private loadingController = inject(LoadingController);
  private auth = inject(AuthService);
  private nav = inject(NavController);
  private toastController = inject(ToastController);

  async entrar(formulario: NgForm): Promise<void> {
    if (formulario.invalid || this.cargando) return;

    this.cargando = true;
    this.error = '';

    const loading = await this.loadingController.create({ message: 'Iniciando sesión…' });
    let mensaje: string;
    try {
      await loading.present();
      mensaje = await this.auth.iniciarSesion(this.correo.trim(), this.password);
    } catch (error) {
      this.error = (error instanceof HttpErrorResponse && error.error?.mensaje) || 'No se pudo iniciar sesión.';
      return;
    } finally {
      await loading.dismiss();
      this.cargando = false;
      this.cambios.markForCheck();
    }

    formulario.resetForm({ correo: '', password: '' });
    await this.nav.navigateRoot('/gastos', { replaceUrl: true });
    const toast = await this.toastController.create({ message: mensaje, color: 'success', duration: 3000 });
    await toast.present();
  }
}
