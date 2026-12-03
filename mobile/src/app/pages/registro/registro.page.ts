import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonInput,
  IonButton,
  LoadingController,
  ToastController
} from '@ionic/angular';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonInput,
    IonButton
  ]
})
export class RegistroPage {

  nombre = '';
  correo = '';
  password = '';
  confirmarPassword = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private loadingController: LoadingController,
    private toastController: ToastController
  ) { }

  async registrar(formulario: NgForm) {

    if (
      formulario.invalid ||
      !this.nombre.trim() ||
      this.password !== this.confirmarPassword
    ) {
      return;
    }

    const loading = await this.loadingController.create({
      message: 'Registrando usuario...'
    });

    await loading.present();

    let registroCorrecto = false;
    let mensaje = '';

    try {

      const respuesta = await firstValueFrom(
        this.authService.registrar(
          this.nombre.trim(),
          this.correo.trim(),
          this.password
        )
      );

      mensaje = respuesta.mensaje;
      registroCorrecto = true;

    } catch (error: any) {

      mensaje = error.error?.mensaje ||
        'No se pudo registrar el usuario';

    } finally {
      await loading.dismiss();
    }

    await this.mostrarMensaje(
      mensaje,
      registroCorrecto ? 'success' : 'danger'
    );

    if (registroCorrecto) {
      formulario.resetForm({
        nombre: '',
        correo: '',
        password: '',
        confirmarPassword: ''
      });

      await this.router.navigate(['/login']);
    }
  }

  async mostrarMensaje(mensaje: string, color: string) {

    const toast = await this.toastController.create({
      message: mensaje,
      duration: 3000,
      color: color,
      position: 'bottom'
    });

    await toast.present();
  }

  irLogin() {
    this.router.navigate(['/login']);
  }

}
