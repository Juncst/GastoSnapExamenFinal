import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { AbstractControl, FormControl, FormGroup, ValidationErrors } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Camera, CameraErrorCode, EncodingType } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonDatetime,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToolbar,
  LoadingController,
  NavController,
  ToastController,
} from '@ionic/angular';

import { CATEGORIAS, Gastos } from '../../services/gastos';

function hoy(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Guatemala' });
}

function validarFecha(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) return null;
  const fecha = control.value.slice(0, 10);
  return fecha > hoy() ? { futura: true } : null;
}

@Component({
  selector: 'app-nuevo-gasto',
  templateUrl: './nuevo-gasto.page.html',
  styleUrl: './nuevo-gasto.page.scss',
  imports: [
    ReactiveFormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonContent,
    IonDatetime,
    IonHeader,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class NuevoGastoPage {
  categorias = CATEGORIAS;
  fechaMaxima = hoy();
  formulario: FormGroup<{
    descripcion: FormControl<string>;
    monto: FormControl<number | null>;
    categoria: FormControl<string>;
    fecha: FormControl<string>;
    nota: FormControl<string>;
  }>;
  foto = '';
  vistaPrevia = '';
  capturando = false;
  guardando = false;
  aviso: { mensaje: string; color: string } | null = null;

  private cambios = inject(ChangeDetectorRef);
  private loadingController = inject(LoadingController);
  private servicio = inject(Gastos);
  private nav = inject(NavController);
  private toastController = inject(ToastController);

  constructor() {
    const builder = inject(FormBuilder);
    const destroyRef = inject(DestroyRef);
    this.formulario = builder.group({
      descripcion: builder.nonNullable.control('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^\s*\S.{1,}\S\s*$/),
      ]),
      monto: builder.control<number | null>(null, [
        Validators.required,
        Validators.min(0.01),
        Validators.max(9999999999.99),
        Validators.pattern(/^\d+(\.\d{1,2})?$/),
      ]),
      categoria: builder.nonNullable.control('', Validators.required),
      fecha: builder.nonNullable.control(hoy(), [Validators.required, validarFecha]),
      nota: builder.nonNullable.control('', Validators.maxLength(150)),
    });

    this.campos.categoria.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((categoria) => {
      const nota = this.campos.nota;
      const obligatoria = [Validators.required, Validators.pattern(/\S/)];
      if (categoria === 'Otros') {
        nota.addValidators(obligatoria);
      } else {
        nota.removeValidators(obligatoria);
      }
      nota.updateValueAndValidity();
    });
  }

  get campos(): NuevoGastoPage['formulario']['controls'] {
    return this.formulario.controls;
  }

  get faltaFoto(): boolean {
    return (this.campos.monto.value ?? 0) >= 100 && !this.foto;
  }

  ionViewWillEnter(): void {
    this.fechaMaxima = hoy();
  }

  ionViewDidLeave(): void {
    this.limpiarFormulario();
  }

  async tomarFoto(): Promise<void> {
    if (this.capturando || this.guardando) return;
    if (Capacitor.getPlatform() !== 'android') {
      this.aviso = { mensaje: 'Abre GastoSnap en Android para usar la cámara.', color: 'danger' };
      return;
    }

    this.capturando = true;
    try {
      let permisos = await Camera.checkPermissions();
      if (permisos.camera !== 'granted') {
        permisos = await Camera.requestPermissions({ permissions: ['camera'] });
      }
      if (permisos.camera !== 'granted') {
        this.mostrarPermisoDenegado();
        return;
      }

      const captura = await Camera.takePhoto({
        quality: 65,
        targetWidth: 1024,
        targetHeight: 1024,
        encodingType: EncodingType.JPEG,
        saveToGallery: false,
      });

      if (!captura.webPath) throw new Error('Captura sin archivo');
      const respuesta = await fetch(captura.webPath);
      if (!respuesta.ok) throw new Error('No se pudo leer la captura');
      const imagen = await respuesta.blob();

      if (imagen.size > 3 * 1024 * 1024) {
        this.aviso = { mensaje: 'La fotografía supera los 3 MB. Vuelve a intentarlo.', color: 'danger' };
        return;
      }

      const base64 = await new Promise<string>((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(String(lector.result).split(',')[1]);
        lector.onerror = () => reject(lector.error);
        lector.readAsDataURL(imagen);
      });
      this.foto = base64;
      this.vistaPrevia = `data:image/jpeg;base64,${base64}`;
    } catch (error) {
      const codigo = (error as { code?: string })?.code;
      if (codigo === CameraErrorCode.TakePhotoCancelled) {
        this.aviso = { mensaje: 'Captura cancelada.', color: 'dark' };
      } else if (codigo === CameraErrorCode.CameraPermissionDenied) {
        this.mostrarPermisoDenegado();
      } else {
        this.aviso = { mensaje: 'No se pudo tomar la fotografía.', color: 'danger' };
      }
    } finally {
      this.capturando = false;
      this.cambios.markForCheck();
    }
  }

  async guardar(): Promise<void> {
    if (this.guardando || this.capturando || this.formulario.invalid || this.faltaFoto) return;
    const { descripcion, monto, categoria, fecha, nota } = this.formulario.getRawValue();
    if (monto === null) return;

    this.guardando = true;
    const loading = await this.loadingController.create({ message: 'Guardando gasto…' });
    let mensaje = '';
    let sesionVencida = false;
    try {
      await loading.present();
      const respuesta = await this.servicio.crear({
        descripcion: descripcion.trim(),
        monto,
        categoria,
        fecha: fecha.slice(0, 10),
        nota: nota.trim(),
        foto: this.foto || undefined,
      });
      mensaje = respuesta.mensaje;
    } catch (error) {
      sesionVencida = error instanceof HttpErrorResponse && error.status === 401;
      if (!sesionVencida) {
        this.aviso = {
          mensaje: (error instanceof HttpErrorResponse && error.error?.mensaje) || 'No se pudo registrar el gasto.',
          color: 'danger',
        };
        return;
      }
    } finally {
      await loading.dismiss();
      this.guardando = false;
      this.cambios.markForCheck();
    }

    if (sesionVencida) {
      await this.servicio.volverAlLogin();
      return;
    }

    this.limpiarFormulario();
    await this.nav.navigateBack('/gastos', { replaceUrl: true });
    const toast = await this.toastController.create({ message: mensaje, color: 'success', duration: 3000 });
    await toast.present();
  }

  private limpiarFormulario() {
    this.formulario.reset({ fecha: hoy() });
    this.foto = '';
    this.vistaPrevia = '';
    this.aviso = null;
  }

  private mostrarPermisoDenegado() {
    this.aviso = {
      mensaje: 'Permiso de cámara rechazado. Puedes habilitarlo en los ajustes de Android.',
      color: 'danger',
    };
  }
}
