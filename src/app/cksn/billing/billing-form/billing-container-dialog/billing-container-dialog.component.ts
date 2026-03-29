import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { OverlayRef } from '@angular/cdk/overlay';
import { Component, EventEmitter, Inject, InjectionToken, OnInit, Output } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ServiceContainerModel } from 'src/app/model/billing_service_container.model';
import { ContainerModel } from 'src/app/model/container.model';
import { RateServiceModel } from 'src/app/model/rate_service.model';

export class ConfirmationAction {
  title: string = "Service with multiple containers";
  message: string = "Are you sure to save this change?";
  service: RateServiceModel;
  serviceContainer: ServiceContainerModel[] = [];
  containers: ContainerModel[] = [];
}

// Injection token to pass data into the overlay component
export const CONTAINER_OVERLAY_DATA = new InjectionToken<ConfirmationAction>('CONTAINER_OVERLAY_DATA');

@Component({
  selector: 'app-billing-container-dialog',
  templateUrl: './billing-container-dialog.component.html',
  styleUrls: ['./billing-container-dialog.component.scss']
})
export class BillingContainerDialogComponent implements OnInit {
  @Output() saved = new EventEmitter<ServiceContainerModel[]>();
  @Output() closed = new EventEmitter<void>();

  billingService: RateServiceModel;
  containerList: ContainerModel[] = [];
  availableContainer: ContainerModel[] = [];

  containerControl = new FormControl();
  inputControl = new FormControl('');
  readonly separatorKeysCodes = [ENTER, COMMA] as const;

  constructor(
    private readonly overlayRef: OverlayRef,
    @Inject(CONTAINER_OVERLAY_DATA) public data: ConfirmationAction
  ) { }

  ngOnInit(): void {
    this.onLoadData();
  }

  onLoadData() {
    this.billingService = this.data.service;
    this.availableContainer = this.data.containers ?? [];
    this.data.serviceContainer = this.data.serviceContainer ?? [];

    // Pre-populate chips from already-saved containers
    this.containerList = this.data.serviceContainer
      .filter(sc => sc.isActive === 1 && sc.container)
      .map(sc => sc.container);
    this.containerControl.setValue(this.containerList);
  }

  displayContainer(container: ContainerModel) {
    return container ? container.containerNo : undefined;
  }

  get selectedIds(): Set<number> {
    return new Set(this.containerList.map(c => c.ID));
  }

  get isAllSelected(): boolean {
    return this.availableContainer.length > 0 &&
      this.availableContainer.every(c => this.selectedIds.has(c.ID));
  }

  get filteredContainerList(): ContainerModel[] {
    const inputVal = typeof this.inputControl.value === 'string'
      ? this.inputControl.value.toLowerCase() : '';
    const ids = this.selectedIds;
    return this.availableContainer.filter(con =>
      !ids.has(con.ID) &&
      con.containerNo.toLowerCase().includes(inputVal)
    );
  }

  toggleSelectAll() {
    if (this.isAllSelected) {
      this.containerList = [];
      this.containerControl.setValue([]);
    } else {
      const unselected = this.availableContainer.filter(c => !this.selectedIds.has(c.ID));
      unselected.forEach(c => {
        if (!this.data.serviceContainer.find(sc => sc.containerID === c.ID)) {
          this.data.serviceContainer.push({
            containerID: c.ID,
            isActive: 1,
            createdDate: new Date(),
            container: c
          } as ServiceContainerModel);
        }
        this.containerList.push(c);
      });
      this.containerControl.setValue(this.containerList);
    }
    this.inputControl.setValue('');
  }

  selectContainer(container: ContainerModel) {
    if (!this.selectedIds.has(container.ID)) {
      let serviceContainer = this.data.serviceContainer.find(sc => sc.containerID === container.ID);
      if (!serviceContainer) {
        serviceContainer = {
          containerID: container.ID,
          isActive: 1,
          createdDate: new Date(),
          container: container
        } as ServiceContainerModel;
        this.data.serviceContainer.push(serviceContainer);
      }
      this.containerList.push(container);
      this.containerControl.setValue(this.containerList);
      this.inputControl.setValue('');
    }
  }

  removeContainer(con: ContainerModel): void {
    const index = this.containerList.indexOf(con);
    if (index >= 0) {
      this.containerList.splice(index, 1);
      this.containerControl.setValue(this.containerList);
    }
  }

  onSave() {
    // Mark removed containers as inactive
    this.data.serviceContainer.forEach(sc => {
      sc.isActive = this.selectedIds.has(sc.containerID) ? 1 : 0;
    });

    this.saved.emit(this.data.serviceContainer);
    this.overlayRef.dispose();
  }

  onClose() {
    this.closed.emit();
    this.overlayRef.dispose();
  }
}
