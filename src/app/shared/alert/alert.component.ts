import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges
} from '@angular/core';

export type AlertType = 'success' | 'error' | 'warning' | 'info' | 'loading';

@Component({
  selector: 'app-alert',
  templateUrl: './alert.component.html',
  styleUrls: ['./alert.component.scss']
})
export class AlertComponent implements OnChanges, OnDestroy {
  @Input() type: AlertType = 'info';
  @Input() message = '';
  @Input() title = '';
  @Input() dismissible = false;
  /** Auto-dismiss after N milliseconds (0 = never) */
  @Input() autoDismiss = 0;

  visible = true;
  private _timer: any;

  readonly config: Record<AlertType, { icon: string }> = {
    success: { icon: 'check_circle' },
    error: { icon: 'error' },
    warning: { icon: 'warning' },
    info: { icon: 'info' },
    loading: { icon: 'hourglass_empty' }
  };

  get icon() { return this.config[this.type]?.icon ?? 'info'; }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['message'] || changes['type']) {
      this.visible = true;
      this._clearTimer();
      if (this.autoDismiss > 0) {
        this._timer = setTimeout(() => { this.visible = false; }, this.autoDismiss);
      }
    }
  }

  dismiss(): void {
    this.visible = false;
    this._clearTimer();
  }

  private _clearTimer(): void {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  ngOnDestroy(): void {
    this._clearTimer();
  }
}
