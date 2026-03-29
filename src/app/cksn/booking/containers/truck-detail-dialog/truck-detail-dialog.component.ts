import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AssetTruckModel, BookingAssetService } from 'src/app/services/asset-tracking/asset-tracking.service';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { Subject } from 'rxjs';

export interface TruckDetailData {
  latitude: number;
  longitude: number;
  currentTruckID: number;
  plateNumber: string;
  trailerNo: string;
  driverName: string;
  driverTel: string;
}

export interface TruckDetailResult {
  action: 'assign' | 'cancel';
  truck: AssetTruckModel | null;
  trailerNo: string;
  plateNumber: string;
  brand: string;
  model: string;
  driverName: string;
  driverTel: string;
}

@Component({
  selector: 'app-truck-detail-dialog',
  templateUrl: './truck-detail-dialog.component.html',
  styleUrls: ['./truck-detail-dialog.component.scss']
})
export class TruckDetailDialogComponent implements OnInit {
  searchText = '';
  truckList: AssetTruckModel[] = [];
  filteredTrucks: AssetTruckModel[] = [];
  selectedTruck: AssetTruckModel | null = null;
  trailerNo = '';
  driverName = '';
  driverTel = '';
  loading = false;
  errorMessage = '';
  search$ = new Subject<string>();

  maxDistance = 10;
  radiusOptions = [10, 30, 50];

  constructor(
    public dialogRef: MatDialogRef<TruckDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TruckDetailData,
    private readonly assetService: BookingAssetService
  ) { }

  ngOnInit(): void {
    this.trailerNo = this.data.trailerNo ?? '';
    this.driverName = this.data.driverName ?? '';
    this.driverTel = this.data.driverTel ?? '';
    this.loadTrucks();
    this.initializeGlobalSearch();
  }

  private loadTrucks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.assetService.ensureAuthenticated().pipe(
      switchMap(() => this.assetService.getNearbyAvailableAssets({
        latitude: this.data.latitude,
        longitude: this.data.longitude,
        maxDistance: this.maxDistance,
        assetType: 'TRUCK',
        page: 1
      }))
    ).subscribe({
      next: (res) => {
        this.loading = false;
        this.truckList = res.success ? res.data : [];
        this.filteredTrucks = [...this.truckList];
        this.selectedTruck = this.truckList.find(t => t.id === this.data.currentTruckID) ?? null;

        // if (!this.selectedTruck) {
        //   this.onClick_Search(this.data.plateNumber);
        // }

        console.log("Truck List: ", this.truckList);
        console.log("selected truck: ", this.selectedTruck);
        console.log("data: ", this.data);

      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.message ?? 'Failed to load trucks';
      }
    });
  }

  onSearch(value: string): void {
    const q = value.toLowerCase();
    this.filteredTrucks = this.truckList.filter(t =>
      (t.plateNumber ?? '').toLowerCase().includes(q) ||
      (t.brand ?? '').toLowerCase().includes(q) ||
      (t.model ?? '').toLowerCase().includes(q) ||
      (t.device?.name ?? '').toLowerCase().includes(q)
    );
  }

  onSelectTruck(truck: AssetTruckModel): void {
    this.selectedTruck = truck;
  }

  isSelected(truck: AssetTruckModel): boolean {
    return this.selectedTruck?.id === truck.id;
  }

  isCurrentlyAssigned(truck: AssetTruckModel): boolean {
    return truck.id === this.data.currentTruckID;
  }

  get hasCurrentTruck(): boolean {
    return !!this.data.currentTruckID;
  }

  onAssignTruck(): void {
    console.log(this.selectedTruck);

    if (!this.selectedTruck) { return; }
    this.dialogRef.close({
      action: 'assign',
      truck: this.selectedTruck,
      plateNumber: this.selectedTruck.plateNumber,
      brand: this.selectedTruck.brand,
      model: this.selectedTruck.model,
      // trailerNo: this.trailerNo,
      driverName: this.selectedTruck.driverName,
      driverTel: this.selectedTruck.driverNumber
    } as TruckDetailResult);
  }

  onCancelTruck(): void {
    this.dialogRef.close({
      action: 'cancel',
      truck: null,
      plateNumber: '',
      brand: '',
      model: '',
      trailerNo: '',
      driverName: '',
      driverTel: ''
    } as TruckDetailResult);
  }

  onClose(): void {
    this.dialogRef.close();
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  onClick_Search(value: string): void {
    this.loading = true;
    this.errorMessage = '';

    this.assetService.ensureAuthenticated().pipe(
      switchMap(() => this.assetService.getAssetsByPlateNo({
        search: value,
      }))
    ).subscribe({
      next: (res) => {
        this.loading = false;
        this.truckList = res.success ? res.data : [];
        this.filteredTrucks = [...this.truckList];
        this.selectedTruck = this.truckList.find(t => t.id === this.data.currentTruckID) ?? null;
        console.log("Search ",this.truckList);

      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.message ?? 'Failed to load trucks';
      }
    });
  }

  refreshData(searchText?: string) {
    this.loadTrucks();
  }

  onRadiusChange(): void {
    this.searchText = '';
    this.loadTrucks();
  }

}
