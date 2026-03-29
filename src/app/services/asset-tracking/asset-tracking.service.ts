import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { environment } from 'src/environments/environment-asset.uat';
import { ResponseBody } from '../../utilities/responsebody';
import { SessionManagement } from 'src/app/utilities/session_management';

export interface AssetTruckDevice {
    id: number;
    imei: string;
    name: string;
    location: { latitude: number; longitude: number; };
}

export interface AssetTruckModel {
    id: number;
    plateNumber: string;
    assetType: string;
    brand: string;
    model: string;
    status: string;
    madeYear: number;
    loadCapacityKg: string;
    distance: number;
    lastUpdate: string;
    device: AssetTruckDevice;
    driverName: string;
    driverNumber: string;
}

export interface NearbyAssetsResponse {
    success: boolean;
    data: AssetTruckModel[];
    totalItems: number;
    page: number;
    pageSize: number;
    totalPages: number;
    message: string;
}

@Injectable({ providedIn: 'root' })
export class BookingAssetService {
    private readonly assetApi = environment.assetApiUrl;

    constructor(
        private readonly http: HttpClient,
        private readonly session: SessionManagement
    ) { }

    private getAuthHeaders(): HttpHeaders {
        return new HttpHeaders({ 'X-Use-Token': this.session.getAssetTrackingToken() });
    }

    isTokenExpired(): boolean {
        const token = this.session.getAssetTrackingToken();
        if (!token) return true;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return Date.now() >= payload.exp * 1000;
        } catch {
            return true;
        }
    }

    private reLogin(): Observable<void> {
        if (!this.isTokenExpired()) {
            return of(undefined);
        }

        this.session.removeAssetTrackingToken();
        return this.http.post<any>(`${this.assetApi}/auth/login`, {
            username: environment.username,
            password: environment.password
        }).pipe(
            catchError((err: HttpErrorResponse) => {
                const msg = err.status === 0
                    ? 'Asset Tracking System is unreachable (network/CORS error)'
                    : `Re-login failed with status ${err.status}`;
                return throwError(() => new Error(msg));
            }),
            switchMap(res => {
                if (res.success && res.data?.token) {
                    this.session.setAssetTrackingToken(res.data.token);
                    return of(undefined);
                }
                return throwError(() => new Error('Re-login failed: ' + (res.message ?? 'Unknown reason')));
            })
        );
    }

    private withTokenRetry<T>(request: () => Observable<T>): Observable<T> {
        return request().pipe(
            catchError((err: HttpErrorResponse) => {
                if (err.status === 0) {
                    console.error('[AssetTracking] Network/CORS error — server unreachable:', err.url);
                    return throwError(() => new Error('Asset Tracking System is unreachable (network/CORS error)'));
                }
                if (err.status === 401) {
                    return this.reLogin().pipe(switchMap(() => request()));
                }
                return throwError(() => err);
            })
        );
    }

    ensureAuthenticated(): Observable<void> {
        if (!this.isTokenExpired()) {
            return of(undefined);
        }
        this.session.removeAssetTrackingToken();
        return this.http.post<any>(`${this.assetApi}/auth/login`, {
            username: environment.username,
            password: environment.password
        }).pipe(
            catchError((err: HttpErrorResponse) => {
                const msg = err.status === 0
                    ? 'Asset Tracking System is unreachable (network/CORS error)'
                    : `Login failed with status ${err.status}`;
                return throwError(() => new Error(msg));
            }),
            switchMap(res => {
                if (res.success && res.data?.token) {
                    this.session.setAssetTrackingToken(res.data.token);
                    return of(undefined);
                }
                return throwError(() => new Error('Login failed: ' + (res.message ?? 'Unknown reason')));
            })
        );
    }

    loginAssetTrackingSystem(username: string, password: string): Observable<any> {
        return this.http.post<any>(`${this.assetApi}/auth/login`, { username, password });
    }

    // Get nearby available assets from Asset Tracking System
    getNearbyAvailableAssets(params: {
        latitude: number;
        longitude: number;
        maxDistance: number;
        assetType: 'TRUCK' | 'TRAILER';
        page: number;
    }): Observable<NearbyAssetsResponse> {
        return this.withTokenRetry(() =>
            this.http.post<NearbyAssetsResponse>(`${this.assetApi}/assets/nearby`, params, { headers: this.getAuthHeaders() })
        );
    }

    // Update Asset status in Asset Tracking System
    updateAssetStatus(truckID: number, status: string): Observable<any> {
        return this.withTokenRetry(() =>
            this.http.put<any>(`${this.assetApi}/assets/${truckID}`, { status }, { headers: this.getAuthHeaders() })
        );
    }

    // Get assets by plateNo from Asset Tracking System
    getAssetsByPlateNo(params: {
        search: string;
    }): Observable<NearbyAssetsResponse> {
        return this.withTokenRetry(() =>
            this.http.post<NearbyAssetsResponse>(`${this.assetApi}/assets/available-linked`, params, { headers: this.getAuthHeaders() })
        );
    }

}