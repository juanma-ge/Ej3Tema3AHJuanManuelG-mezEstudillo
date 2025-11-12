// src/app/services/location.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Geolocation, Position } from '@capacitor/geolocation';

export interface SimplePosition {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  timestamp?: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private pos$ = new BehaviorSubject<SimplePosition | null>(null);
  private watching = false;
  private watchId: string | number | null = null;
  private error$ = new BehaviorSubject<string | null>(null);

  constructor() {}

  get position$(): Observable<SimplePosition | null> {
    return this.pos$.asObservable();
  }

  get errorObservable(): Observable<string | null> {
    return this.error$.asObservable();
  }

  /** Pedir permisos (Capacitor) */
async requestPermissions(): Promise<boolean> {
  try {
    const result = await Geolocation.requestPermissions();

    // El resultado puede variar según la versión de Capacitor:
    // { location: 'granted' | 'denied' | 'prompt' }
    const status = (result as any).location ?? result;

    if (status === 'granted' || status === 'always' || status === 'when_in_use') {
      return true;
    }

    return false;
  } catch (err) {
    console.warn('Error al pedir permisos', err);
    return false;
  }
}


  /** Pedimos la posición una vez */
  async getCurrentPosition(): Promise<SimplePosition | null> {
    try {
      const r = await Geolocation.getCurrentPosition();
      const simple: SimplePosition = {
        latitude: r.coords.latitude,
        longitude: r.coords.longitude,
        accuracy: r.coords.accuracy,
        timestamp: r.timestamp ?? Date.now()
      };
      this.pos$.next(simple);
      this.error$.next(null);
      return simple;
    } catch (err: any) {
      // Fallback para web
      if ((navigator as any).geolocation) {
        return new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            pos => {
              const simple: SimplePosition = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
                timestamp: pos.timestamp
              };
              this.pos$.next(simple);
              this.error$.next(null);
              resolve(simple);
            },
            e => {
              this.error$.next(e?.message ?? 'Error al obtener ubicación');
              reject(e);
            }
          );
        });
      }
      this.error$.next(err?.message ?? 'Error desconocido al obtener ubicación');
      return null;
    }
  }

  /** Inicia watch en posición — actualiza pos$ constantemente */
  async startWatching(): Promise<void> {
    if (this.watching) return;
    try {
      // pedir permisos primero
      await this.requestPermissions();
      // start watch (Capacitor)
      // @ts-ignore
      this.watchId = await Geolocation.watchPosition({}, (position: Position | null, err: any) => {
        if (err) {
          this.error$.next(err.message ?? 'Error watchPosition');
          return;
        }
        if (!position) return;
        const simple: SimplePosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp ?? Date.now()
        };
        this.pos$.next(simple);
        this.error$.next(null);
      });
      this.watching = true;
    } catch (err: any) {
      // Fallback a navegador watchPosition
      if ((navigator as any).geolocation) {
        this.watchId = navigator.geolocation.watchPosition(
          pos => {
            const simple: SimplePosition = {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              timestamp: pos.timestamp
            };
            this.pos$.next(simple);
            this.error$.next(null);
          },
          e => this.error$.next(e?.message ?? 'Error watchPosition'),
          { enableHighAccuracy: true, maximumAge: 1000 }
        );
        this.watching = true;
        return;
      }
      this.error$.next(err?.message ?? 'No se pudo iniciar el watch de ubicación');
    }
  }

  /** Para el watch */
  async stopWatching(): Promise<void> {
    if (!this.watching) return;
    try {
      if ((navigator as any).geolocation && typeof this.watchId === 'number') {
        navigator.geolocation.clearWatch(this.watchId as number);
      } else {
        // @ts-ignore
        await Geolocation.clearWatch({ id: this.watchId as string });
      }
    } catch (err) {
      console.warn('stopWatching error', err);
    } finally {
      this.watchId = null;
      this.watching = false;
    }
  }
}

