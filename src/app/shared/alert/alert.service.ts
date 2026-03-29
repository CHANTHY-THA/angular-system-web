import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AlertType } from './alert.component';

export type AlertPosition =
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center';

export interface AlertSnackState {
  type: AlertType;
  message: string;
  title?: string;
  autoDismiss: number;
  position: AlertPosition;
}

export interface AlertOptions {
  title?: string;
  duration?: number;
  position?: AlertPosition;
}

@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly _state$ = new BehaviorSubject<AlertSnackState | null>(null);
  readonly state$ = this._state$.asObservable();

  show(type: AlertType, message: string, options: AlertOptions = {}): void {
    this._state$.next({
      type,
      message,
      title:      options.title    ?? '',
      autoDismiss: options.duration ?? 3000,
      position:   options.position ?? 'top-right'
    });
  }

  success(message: string, options: AlertOptions = {}): void { this.show('success', message, { duration: 3000, ...options }); }
  error  (message: string, options: AlertOptions = {}): void { this.show('error',   message, { duration: 4000, ...options }); }
  warning(message: string, options: AlertOptions = {}): void { this.show('warning', message, { duration: 4000, ...options }); }
  info   (message: string, options: AlertOptions = {}): void { this.show('info',    message, { duration: 3000, ...options }); }

  clear(): void { this._state$.next(null); }
}
