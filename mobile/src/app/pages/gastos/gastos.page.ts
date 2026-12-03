import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import type { OnDestroy } from '@angular/core';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonAlert,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToast,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';

import { AuthService } from '../../services/auth.service';
import type { Gasto } from '../../services/gastos';
import { CATEGORIAS, Gastos } from '../../services/gastos';

@Component({
  selector: 'app-gastos',
  templateUrl: './gastos.page.html',
  styleUrl: './gastos.page.scss',
  imports: [
    DecimalPipe,
    RouterLink,
    IonAlert,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonChip,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonList,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class GastosPage implements OnDestroy {
  categorias = CATEGORIAS;
  categoria = '';
  nombre = '';
  gastos: Gasto[] = [];
  fotos: Record<number, string> = {};
  cargando = false;
  eliminando = false;
  saliendo = false;
  errorConsulta = false;
  aviso: { mensaje: string; color: string } | null = null;
  porEliminar: Gasto | null = null;
  botonesConfirmacion = [
    { text: 'Cancelar', role: 'cancel' },
    { text: 'Eliminar', role: 'confirm' },
  ];

  private consulta = 0;

  private cambios = inject(ChangeDetectorRef);
  private servicio = inject(Gastos);
  private auth = inject(AuthService);
  private nav = inject(NavController);

  constructor() {
    addIcons({ add });
  }

  get gastosVisibles(): Gasto[] {
    return this.categoria ? this.gastos.filter((gasto) => gasto.categoria === this.categoria) : this.gastos;
  }

  get total(): number {
    return this.gastosVisibles.reduce((suma, gasto) => suma + Math.round(gasto.monto * 100), 0) / 100;
  }

  ionViewWillEnter(): void {
    void this.cargar();
  }

  ionViewDidLeave(): void {
    this.cargando = false;
    this.limpiarFotos();
    this.cambios.markForCheck();
  }

  ngOnDestroy(): void {
    this.limpiarFotos();
  }

  async cargar(): Promise<void> {
    this.limpiarFotos();
    const consulta = this.consulta;
    this.cargando = true;
    this.errorConsulta = false;
    this.cambios.markForCheck();

    try {
      const sesion = await this.auth.obtenerSesion();
      if (consulta !== this.consulta) return;
      this.nombre = sesion?.usuario.nombre ?? '';
      this.cambios.markForCheck();
      const gastos = await this.servicio.listar();
      if (consulta !== this.consulta) return;
      this.gastos = gastos;
      void Promise.all(gastos.map((gasto) => this.cargarFoto(gasto, consulta)));
    } catch (error) {
      if (consulta !== this.consulta) return;
      this.gastos = [];
      this.errorConsulta = true;
      this.mostrarError(error, 'No se pudieron consultar los gastos.');
    } finally {
      if (consulta === this.consulta) {
        this.cargando = false;
        this.cambios.markForCheck();
      }
    }
  }

  async confirmarEliminacion(rol?: string): Promise<void> {
    const gasto = this.porEliminar;
    this.porEliminar = null;
    if (rol !== 'confirm' || !gasto || this.eliminando) return;

    this.eliminando = true;
    try {
      const respuesta = await this.servicio.eliminar(gasto.id);
      this.gastos = this.gastos.filter((item) => item.id !== gasto.id);
      this.aviso = { mensaje: respuesta.mensaje, color: 'success' };
      await this.cargar();
    } catch (error) {
      this.mostrarError(error, 'No se pudo eliminar el gasto.');
    } finally {
      this.eliminando = false;
      this.cambios.markForCheck();
    }
  }

  async salir(): Promise<void> {
    if (this.saliendo) return;
    this.saliendo = true;
    try {
      await this.auth.cerrarSesion();
      this.limpiarFotos();
      this.gastos = [];
      await this.nav.navigateRoot('/login', { replaceUrl: true });
    } catch (error) {
      this.mostrarError(error, 'No se pudo cerrar la sesión.');
    } finally {
      this.saliendo = false;
      this.cambios.markForCheck();
    }
  }

  private async cargarFoto(gasto: Gasto, consulta: number) {
    if (!gasto.foto_url) return;

    try {
      const imagen = await this.servicio.obtenerFoto(gasto.foto_url);
      if (consulta === this.consulta) {
        this.fotos[gasto.id] = URL.createObjectURL(imagen);
        this.cambios.markForCheck();
      }
    } catch (error) {
      if (consulta === this.consulta) {
        this.mostrarError(error, 'No se pudo cargar un recibo.');
      }
    }
  }

  private limpiarFotos() {
    this.consulta++;
    Object.values(this.fotos).forEach((url) => URL.revokeObjectURL(url));
    this.fotos = {};
  }

  private mostrarError(error: unknown, mensaje: string) {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        this.cargando = false;
        this.eliminando = false;
        this.cambios.markForCheck();
        void this.servicio.volverAlLogin();
        return;
      }
      mensaje = error.error?.mensaje || mensaje;
    }
    this.aviso = { mensaje, color: 'danger' };
    this.cambios.markForCheck();
  }
}
