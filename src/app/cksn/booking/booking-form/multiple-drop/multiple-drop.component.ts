import { Component, Inject, OnInit, OnDestroy, NgZone } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ContainerModel } from 'src/app/model/container.model';
import { MultipleDelivery } from 'src/app/model/multipleDelivery.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';

declare const L: any;

@Component({
  selector: 'app-multiple-drop',
  templateUrl: './multiple-drop.component.html',
  styleUrls: ['./multiple-drop.component.scss']
})
export class MultipleDropComponent implements OnInit, OnDestroy {
  dataSource: ContainerModel[]
  multiDelivery: MultipleDelivery[] = []
  refCon: { ID: number | undefined; key: string }
  public minMultiDropDate = new Date()

  contactName: string = '';
  phoneContact: string = '';
  deliveryAddress: string = '';
  multipleDeliverDate: any;
  isAllContainer: boolean = false;

  // Geolocation
  newLatitude: number = null;
  newLongitude: number = null;

  // Map state
  isMapOpen: boolean = false;
  mapRow: MultipleDelivery = null; // null = new-row form is the active edit target
  mapTitle: string = '';
  private map: any = null;
  private markers: { [key: string]: any } = {}; // key = row.key or 'new'

  constructor(
    public dialogRef: MatDialogRef<MultipleDropComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private readonly datePip: DateFormatPipe,
    private readonly matSnackbar: MatSnackBar,
    private readonly ngZone: NgZone
  ) { }

  ngOnInit(): void {
    this.multiDelivery = this.data.container.multiDelivery;
    this.dataSource = this.data.dataSource;
    this.refCon = this.data.refCon;
  }

  ngOnDestroy(): void {
    this.destroyMap();
  }

  // ──────────────────────────────────────────────────────────────
  //  Map — open / close / init
  // ──────────────────────────────────────────────────────────────

  onClick_OpenMapForNewRow() {
    this.mapRow = null;
    this.mapTitle = 'New Delivery';
    if (this.isMapOpen) {
      this.refreshMarkerIcons();
      const lat = this.newLatitude || this.firstPinnedLat() || 11.5564;
      const lng = this.newLongitude || this.firstPinnedLng() || 104.9282;
      this.map.panTo([lat, lng]);
    } else {
      this.isMapOpen = true;
      const lat = this.newLatitude || this.firstPinnedLat() || 11.5564;
      const lng = this.newLongitude || this.firstPinnedLng() || 104.9282;
      setTimeout(() => this.initMap(lat, lng), 250);
    }
  }

  onClick_OpenMapForRow(row: MultipleDelivery) {
    this.mapRow = row;
    this.mapTitle = `${row.contactName || 'Delivery'} — ${row.address || ''}`;
    if (this.isMapOpen) {
      this.refreshMarkerIcons();
      const lat = row.latitude || this.firstPinnedLat() || 11.5564;
      const lng = row.longitude || this.firstPinnedLng() || 104.9282;
      this.map.panTo([lat, lng]);
    } else {
      this.isMapOpen = true;
      const lat = row.latitude || this.firstPinnedLat() || 11.5564;
      const lng = row.longitude || this.firstPinnedLng() || 104.9282;
      setTimeout(() => this.initMap(lat, lng), 250);
    }
  }

  onClick_CloseMap() {
    this.destroyMap();
    this.isMapOpen = false;
    this.mapRow = null;
    this.mapTitle = '';
  }

  onClick_OpenInGoogleMaps(row: MultipleDelivery) {
    if (row.latitude && row.longitude) {
      window.open(`https://www.google.com/maps?q=${row.latitude},${row.longitude}`, '_blank');
    }
  }

  onClick_ClearNewRowLocation() {
    this.newLatitude = null;
    this.newLongitude = null;
    if (this.map && this.markers['new']) {
      this.markers['new'].remove();
      delete this.markers['new'];
    }
  }

  onClick_ClearRowLocation(row: MultipleDelivery) {
    row.latitude = null;
    row.longitude = null;
    if (this.map && this.markers[row.key]) {
      this.markers[row.key].remove();
      delete this.markers[row.key];
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Map helpers
  // ──────────────────────────────────────────────────────────────

  private firstPinnedLat(): number | null {
    const row = this.multiDelivery.find(r => r.latitude);
    return row ? row.latitude : null;
  }

  private firstPinnedLng(): number | null {
    const row = this.multiDelivery.find(r => r.longitude);
    return row ? row.longitude : null;
  }

  private activeIcon(): any {
    return L.divIcon({
      html: `<span class="material-icons map-pin-icon map-pin-active">place</span>`,
      className: 'map-pin-wrapper',
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36]
    });
  }

  private inactiveIcon(label: string): any {
    return L.divIcon({
      html: `<div class="map-pin-badge">${label}</div>`,
      className: 'map-pin-wrapper',
      iconSize: [22, 22],
      iconAnchor: [11, 22],
      popupAnchor: [0, -22]
    });
  }

  private newRowIcon(active: boolean): any {
    return L.divIcon({
      html: `<span class="material-icons map-pin-icon ${active ? 'map-pin-new-active' : 'map-pin-new'}">add_location</span>`,
      className: 'map-pin-wrapper',
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36]
    });
  }

  private initMap(lat: number, lng: number) {
    this.destroyMap();

    this.map = L.map('delivery-map', { zoomControl: true }).setView([lat, lng], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(this.map);

    // Add markers for all existing rows that have coordinates
    this.multiDelivery.forEach((row, i) => {
      if (row.latitude && row.longitude) {
        this.addRowMarker(row, i + 1);
      }
    });

    // Add new-row marker if coordinates are already set
    if (this.newLatitude && this.newLongitude) {
      this.addNewRowMarker();
    }

    // Fit all markers into view when there are multiple
    const markerKeys = Object.keys(this.markers);
    if (markerKeys.length > 1) {
      const bounds = L.latLngBounds(markerKeys.map(k => this.markers[k].getLatLng()));
      this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }

    // Map click → set coordinates for the active row and move/create its marker
    this.map.on('click', (e: any) => {
      this.ngZone.run(() => {
        const clickLat = +e.latlng.lat.toFixed(7);
        const clickLng = +e.latlng.lng.toFixed(7);
        this.applyCoords(clickLat, clickLng);
        const key = this.mapRow ? this.mapRow.key : 'new';
        if (this.markers[key]) {
          this.markers[key].setLatLng([clickLat, clickLng]);
        } else if (this.mapRow) {
          this.addRowMarker(this.mapRow, this.multiDelivery.indexOf(this.mapRow) + 1);
        } else {
          this.addNewRowMarker();
        }
      });
    });
  }

  private addRowMarker(row: MultipleDelivery, index: number) {
    const isActive = this.mapRow === row;
    const icon = isActive ? this.activeIcon() : this.inactiveIcon(String(index));
    const m = L.marker([row.latitude, row.longitude], { draggable: true, icon }).addTo(this.map);
    m.bindTooltip(`#${index}: ${row.contactName || 'Delivery'}`, { permanent: false });

    m.on('dragend', (e: any) => {
      this.ngZone.run(() => {
        const pos = e.target.getLatLng();
        row.latitude = +pos.lat.toFixed(7);
        row.longitude = +pos.lng.toFixed(7);
      });
    });

    m.on('click', () => {
      this.ngZone.run(() => {
        this.mapRow = row;
        this.mapTitle = `${row.contactName || 'Delivery'} — ${row.address || ''}`;
        this.refreshMarkerIcons();
      });
    });

    this.markers[row.key] = m;
  }

  private addNewRowMarker() {
    const icon = this.newRowIcon(this.mapRow === null);
    const m = L.marker([this.newLatitude, this.newLongitude], { draggable: true, icon }).addTo(this.map);
    m.bindTooltip('New Delivery', { permanent: false });

    m.on('dragend', (e: any) => {
      this.ngZone.run(() => {
        const pos = e.target.getLatLng();
        this.newLatitude = +pos.lat.toFixed(7);
        this.newLongitude = +pos.lng.toFixed(7);
      });
    });

    m.on('click', () => {
      this.ngZone.run(() => {
        this.mapRow = null;
        this.mapTitle = 'New Delivery';
        this.refreshMarkerIcons();
      });
    });

    this.markers['new'] = m;
  }

  private refreshMarkerIcons() {
    this.multiDelivery.forEach((row, i) => {
      if (this.markers[row.key]) {
        const isActive = this.mapRow === row;
        this.markers[row.key].setIcon(isActive ? this.activeIcon() : this.inactiveIcon(String(i + 1)));
      }
    });
    if (this.markers['new']) {
      this.markers['new'].setIcon(this.newRowIcon(this.mapRow === null));
    }
  }

  private applyCoords(lat: number, lng: number) {
    if (this.mapRow) {
      this.mapRow.latitude = lat;
      this.mapRow.longitude = lng;
    } else {
      this.newLatitude = lat;
      this.newLongitude = lng;
    }
  }

  get currentMapLat(): number {
    return this.mapRow ? this.mapRow.latitude : this.newLatitude;
  }

  get currentMapLng(): number {
    return this.mapRow ? this.mapRow.longitude : this.newLongitude;
  }

  get pinnedCount(): number {
    return this.multiDelivery.filter(r => r.latitude && r.longitude).length;
  }

  private destroyMap() {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.markers = {};
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Paste multiple drop
  // ──────────────────────────────────────────────────────────────

  onMultipleDrop($event: any) {
    let dataPaste = $event.dataPaste;
    if (dataPaste[0].length > 0) {
      if (dataPaste[0][0] != "" || dataPaste[0][0] == '\r') {
        dataPaste.splice(-1, 1);
      }

      for (let rowIndex in dataPaste) {
        if (dataPaste[rowIndex].length >= 3 &&
          ((dataPaste[rowIndex][0] != '\r' && dataPaste[rowIndex][0] != '') &&
            (dataPaste[rowIndex][1] != '\r' && dataPaste[rowIndex][1] != '') &&
            (dataPaste[rowIndex][2] != '\r' && dataPaste[rowIndex][2] != '') &&
            (dataPaste[rowIndex][3] != '\r' && dataPaste[rowIndex][3] != ''))
        ) {

          if (this.isAllContainer) {
            this.dataSource.forEach(con => {
              let multi = new MultipleDelivery();
              multi.isActive = 1;
              multi.contactName = dataPaste[rowIndex][0].trim();
              multi.phoneContact = dataPaste[rowIndex][1].trim();
              multi.address = dataPaste[rowIndex][2].trim();
              multi.deliveryDate = dataPaste[rowIndex][3];

              if (multi.contactName == '' || dataPaste[rowIndex][0] == '\r') {
                this.matSnackbar.open("Something wrong when add multi drop", "Invalid", { duration: 4000 });
              }

              multi.key = ComponentUtilities.UUID();
              if (con.multiDelivery.length < 1) {
                con.multiDelivery.push(multi);
                this.matSnackbar.open("Success", "success", { duration: 4000 });
              }
            });

          } else {
            const index = this.dataSource.findIndex(item => item.key == this.refCon.key);
            if (this.dataSource[index].multiDelivery.length < 1) {
              let multi = new MultipleDelivery();
              multi.isActive = 1;
              multi.contactName = dataPaste[rowIndex][0].trim();
              multi.phoneContact = dataPaste[rowIndex][1].trim();
              multi.address = dataPaste[rowIndex][2].trim();
              multi.deliveryDate = dataPaste[rowIndex][3];

              if (multi.contactName == '' || dataPaste[rowIndex][0] == '\r') {
                this.matSnackbar.open("Something wrong when add multi drop", "Invalid", { duration: 4000 });
              }

              multi.key = ComponentUtilities.UUID();
              this.dataSource[index].multiDelivery.push(multi);
              this.multiDelivery = this.dataSource[index].multiDelivery;
              this.matSnackbar.open("Success", "success", { duration: 4000 });

            } else {
              this.matSnackbar.open("You can not add multiple more than one!", "Invalid", { duration: 4000 });
            }
          }
          setTimeout(() => {
            this.contactName = "";
            this.phoneContact = "";
            this.deliveryAddress = "";
            this.multipleDeliverDate = "";
          }, 100);
        }
      }
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Add delivery row
  // ──────────────────────────────────────────────────────────────

  onClick_AddMultiDelivery() {
    if (this.contactName && this.phoneContact && this.deliveryAddress && this.multipleDeliverDate) {
      if (this.isAllContainer) {
        this.dataSource.forEach(con => {
          let multi = new MultipleDelivery();
          multi.contactName = this.contactName;
          multi.phoneContact = this.phoneContact;
          multi.address = this.deliveryAddress;
          multi.deliveryDate = this.multipleDeliverDate;
          multi.latitude = this.newLatitude;
          multi.longitude = this.newLongitude;
          multi.key = ComponentUtilities.UUID();
          multi.isActive = 1;
          con.multiDelivery.push(multi);
        });
        this.matSnackbar.open("Success", "success", { duration: 3000 });

      } else {
        let multi = new MultipleDelivery();
        multi.contactName = this.contactName;
        multi.phoneContact = this.phoneContact;
        multi.address = this.deliveryAddress;
        multi.deliveryDate = this.multipleDeliverDate;
        multi.latitude = this.newLatitude;
        multi.longitude = this.newLongitude;
        multi.key = ComponentUtilities.UUID();
        multi.isActive = 1;
        this.multiDelivery.push(multi);

        // Sync map: promote the 'new' marker to a numbered row marker
        if (this.map && multi.latitude && multi.longitude) {
          if (this.markers['new']) {
            this.markers['new'].remove();
            delete this.markers['new'];
          }
          this.addRowMarker(multi, this.multiDelivery.length);
        }

        this.matSnackbar.open("Success", "success", { duration: 3000 });
      }

      this.contactName = '';
      this.phoneContact = '';
      this.deliveryAddress = '';
      this.multipleDeliverDate = '';
      this.newLatitude = null;
      this.newLongitude = null;

      // Keep map open; reset active target to new-row form
      this.mapRow = null;
      this.mapTitle = 'New Delivery';
      if (this.map) {
        this.refreshMarkerIcons();
      }
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Inline edit
  // ──────────────────────────────────────────────────────────────

  rowSelected = new MultipleDelivery();

  startEditMultiDelivery(row: MultipleDelivery) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
    } else {
      this.rowSelected.editing = false;
      row.editing = true;
      row.deliveryDate = this.datePip.formatdate(row.deliveryDate, 'yyyy-MM-ddThh:mm');
      this.rowSelected = row;
    }
  }

  onEnter(row: MultipleDelivery) {
    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;
      this.rowSelected = row;
    } else {
      this.rowSelected.editing = false;
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Delete
  // ──────────────────────────────────────────────────────────────

  onClick_deleteMultiDelivery(row: MultipleDelivery) {
    const indexMultiple = this.multiDelivery.indexOf(row);
    const indexCon = this.dataSource.findIndex(item => item.key == this.refCon.key);

    // Remove marker from map before deleting
    if (this.map && this.markers[row.key]) {
      this.markers[row.key].remove();
      delete this.markers[row.key];
    }

    // If this row was the active map target, reset to new-row form
    if (this.mapRow === row) {
      this.mapRow = null;
      this.mapTitle = 'New Delivery';
    }

    if (this.multiDelivery[indexMultiple].ID == undefined) {
      this.multiDelivery.splice(indexMultiple, 1);
      this.matSnackbar.open("Deleted", "success", { duration: 4000 });
    } else {
      this.multiDelivery[indexMultiple].isActive = 0;
      this.multiDelivery = this.multiDelivery.filter(res => res.isActive == 1);
      this.dataSource[indexCon].multiDelivery = this.multiDelivery;
      this.matSnackbar.open("Deleted", "success", { duration: 4000 });
    }

    // Re-number remaining markers
    if (this.map) {
      this.refreshMarkerIcons();
    }
  }
}
